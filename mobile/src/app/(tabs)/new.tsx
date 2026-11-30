import { formatPlace } from "@food-swap/shared/places";
import { createListingSchema, type ListingFormValues } from "@food-swap/shared/schemas/listing";
import type { Place } from "@food-swap/shared/types";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Keyboard, Platform, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EndDatePicker } from "@/components/EndDatePicker";
import { FormField } from "@/components/FormField";
import { OfflineBanner } from "@/components/OfflineBanner";
import { PlacePicker } from "@/components/PlacePicker";
import { RadioGroup } from "@/components/RadioGroup";
import { RequireLogin } from "@/components/RequireLogin";
import { Select } from "@/components/Select";
import { ServerErrorNotice } from "@/components/ServerErrorNotice";
import { TagSelect } from "@/components/TagSelect";
import { TextField } from "@/components/TextField";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useCategories } from "@/hooks/useCategories";
import { useCreateListing } from "@/hooks/useCreateListing";
import { useFirstErrorFocus } from "@/hooks/useFirstErrorFocus";
import { useIsOnline } from "@/hooks/useIsOnline";
import { useTags } from "@/hooks/useTags";
import { cn } from "@/lib/utils";

const EMPTY_VALUES = {
	title: "",
	description: "",
	image: "",
	placeId: "",
	categoryId: "",
	tagIds: [],
	endDate: "",
};

const LABELS = {
	title: "Titel",
	description: "Beschreibung",
	image: "Bild (URL)",
	placeId: "Ort",
	categoryId: "Kategorie",
	type: "Ich möchte …",
	endDate: "Verfügbar bis",
};

export default function New() {
	return (
		<RequireLogin>
			<NewListingForm />
		</RequireLogin>
	);
}

function NewListingForm() {
	const [place, setPlace] = useState<Place | null>(null);
	const [placeQuery, setPlaceQuery] = useState("");
	const router = useRouter();
	const isOnline = useIsOnline();
	const createListing = useCreateListing();
	const { data: categories = [], isError: categoriesFailed } = useCategories();
	const { data: tags = [], isError: tagsFailed } = useTags();
	// The form scrolls behind the status bar (no header)
	const insets = useSafeAreaInsets();
	const { scrollProps, fieldProps, inputRef, focusFirstError } = useFirstErrorFocus(
		LABELS,
		insets.top,
	);
	const form = useForm<ListingFormValues>({
		resolver: zodResolver(createListingSchema()),
		defaultValues: EMPTY_VALUES,
		mode: "onSubmit",
		reValidateMode: "onChange",
		// focusFirstError also scrolls to fields that aren't text inputs
		shouldFocusError: false,
	});

	function onValid(values: ListingFormValues) {
		createListing.mutate(values, {
			onSuccess: (listing) => {
				resetForm();
				router.push(`/listings/${listing.id}`);
			},
		});
	}

	function resetForm() {
		form.reset();
		setPlace(null);
		setPlaceQuery("");
		createListing.reset();
	}

	return (
		<View className="flex-1 bg-background">
			<KeyboardAwareScrollView
				{...scrollProps}
				className="flex-1 bg-background"
				contentContainerClassName={cn(
					"gap-4 p-6",
					// iOS adds the status bar inset itself (contentInsetAdjustmentBehavior)
					Platform.OS === "android" && "pt-safe-offset-6",
				)}
				contentInsetAdjustmentBehavior="automatic"
				keyboardShouldPersistTaps="handled"
				bottomOffset={160}
			>
				{(categoriesFailed || tagsFailed) && (
					<ServerErrorNotice message="Die Daten konnten nicht geladen werden." />
				)}
				<View {...fieldProps("title")}>
					<Controller
						name="title"
						control={form.control}
						render={({ field, fieldState }) => (
							<TextField
								ref={inputRef("title")}
								label={LABELS.title}
								placeholder="Tomaten"
								value={field.value}
								onChangeText={field.onChange}
								onBlur={field.onBlur}
								error={fieldState.error?.message}
							/>
						)}
					/>
				</View>
				<View {...fieldProps("description")}>
					<Controller
						name="description"
						control={form.control}
						render={({ field, fieldState }) => (
							<TextField
								ref={inputRef("description")}
								label={LABELS.description}
								placeholder="3 Tomaten von meiner Ernte …"
								multiline={true}
								value={field.value}
								onChangeText={field.onChange}
								onBlur={field.onBlur}
								error={fieldState.error?.message}
							/>
						)}
					/>
				</View>
				<View {...fieldProps("image")}>
					<Controller
						name="image"
						control={form.control}
						render={({ field, fieldState }) => (
							<TextField
								ref={inputRef("image")}
								label={LABELS.image}
								placeholder="https://placeholder.png"
								keyboardType="url"
								autoCapitalize="none"
								autoCorrect={false}
								value={field.value}
								onChangeText={field.onChange}
								onBlur={field.onBlur}
								error={fieldState.error?.message}
							/>
						)}
					/>
				</View>
				<View {...fieldProps("placeId")}>
					<Controller
						name="placeId"
						control={form.control}
						render={({ field, fieldState }) => (
							<PlacePicker
								ref={inputRef("placeId")}
								query={placeQuery}
								selectedPlace={place}
								error={fieldState.error?.message}
								onQueryChange={(value) => {
									setPlaceQuery(value);
									setPlace(null);
									field.onChange("");
								}}
								onSelect={(selected) => {
									setPlace(selected);
									setPlaceQuery(formatPlace(selected));
									field.onChange(selected.id);
									Keyboard.dismiss();
								}}
							/>
						)}
					/>
				</View>
				<View {...fieldProps("categoryId")}>
					<Controller
						name="categoryId"
						control={form.control}
						render={({ field, fieldState }) => (
							<Select
								label={LABELS.categoryId}
								placeholder="Kategorie wählen"
								options={categories.map((item) => ({
									value: item.id,
									label: item.name,
								}))}
								value={field.value}
								onValueChange={field.onChange}
								error={fieldState.error?.message}
							/>
						)}
					/>
				</View>
				<Controller
					name="tagIds"
					control={form.control}
					render={({ field }) => (
						<FormField label="Tags">
							<TagSelect tags={tags} value={field.value} onChange={field.onChange} />
						</FormField>
					)}
				/>
				<View {...fieldProps("type")}>
					<Controller
						name="type"
						control={form.control}
						render={({ field, fieldState }) => (
							<RadioGroup
								label={LABELS.type}
								options={[
									{ value: "swap", label: "tauschen" },
									{ value: "giveaway", label: "verschenken" },
								]}
								value={field.value ?? ""}
								onValueChange={field.onChange}
								error={fieldState.error?.message}
							/>
						)}
					/>
				</View>
				<View {...fieldProps("endDate")}>
					<Controller
						name="endDate"
						control={form.control}
						render={({ field, fieldState }) => (
							<EndDatePicker
								label={LABELS.endDate}
								value={field.value}
								onChange={field.onChange}
								error={fieldState.error?.message}
							/>
						)}
					/>
				</View>
				{isOnline && createListing.isError && (
					<ServerErrorNotice message="Das Angebot konnte nicht erstellt werden. Bitte versuche es später noch mal." />
				)}
				<Button
					disabled={!isOnline || createListing.isPending}
					onPress={() =>
						form.handleSubmit(onValid, (errors) =>
							focusFirstError((name) => errors[name]?.message),
						)()
					}
				>
					<Text>Erstellen</Text>
				</Button>
				<Button variant="outline" onPress={resetForm}>
					<Text>Abbrechen</Text>
				</Button>
			</KeyboardAwareScrollView>
			<OfflineBanner />
		</View>
	);
}
