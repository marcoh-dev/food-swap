import { formatPlace } from "@food-swap/shared/places";
import { createListingSchema, type ListingFormValues } from "@food-swap/shared/schemas/listing";
import type { CurrentUser, Place } from "@food-swap/shared/types";
import { zodResolver } from "@hookform/resolvers/zod";
import { Stack, usePreventRemove, useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { ActivityIndicator, Alert, Keyboard, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import { EndDatePicker } from "@/components/EndDatePicker";
import { FormField } from "@/components/FormField";
import { HeaderSaveButton } from "@/components/HeaderSaveButton";
import { OfflineBanner } from "@/components/OfflineBanner";
import { PlacePicker } from "@/components/PlacePicker";
import { RadioGroup } from "@/components/RadioGroup";
import { RequireLogin } from "@/components/RequireLogin";
import { Select } from "@/components/Select";
import { ServerErrorNotice } from "@/components/ServerErrorNotice";
import { TagSelect } from "@/components/TagSelect";
import { TextField } from "@/components/TextField";
import { useCategories } from "@/hooks/useCategories";
import { useCreateListing } from "@/hooks/useCreateListing";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useFirstErrorFocus } from "@/hooks/useFirstErrorFocus";
import { useIsOnline } from "@/hooks/useIsOnline";
import { useTags } from "@/hooks/useTags";
import { useThemeColor } from "@/hooks/useThemeColor";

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

export default function NewListing() {
	return (
		<RequireLogin>
			<NewListingContent />
		</RequireLogin>
	);
}

function NewListingContent() {
	const { data: user } = useCurrentUser();
	const mutedForeground = useThemeColor("--muted-foreground");

	if (!user) {
		return (
			<View className="flex-1 items-center justify-center bg-background">
				<ActivityIndicator size="large" color={mutedForeground} />
			</View>
		);
	}

	// Mounted only with loaded data, so the form starts with the profile's place, like on the web
	return <NewListingForm user={user} />;
}

function NewListingForm({ user }: { user: CurrentUser }) {
	const initialPlaceQuery = user.place ? formatPlace(user.place) : "";
	const [place, setPlace] = useState<Place | null>(user.place ?? null);
	const [placeQuery, setPlaceQuery] = useState(initialPlaceQuery);
	const router = useRouter();
	const isOnline = useIsOnline();
	const createListing = useCreateListing();
	const { data: categories = [], isError: categoriesFailed } = useCategories();
	const { data: tags = [], isError: tagsFailed } = useTags();
	const { scrollProps, fieldProps, inputRef, focusFirstError } = useFirstErrorFocus(LABELS);
	const form = useForm<ListingFormValues>({
		resolver: zodResolver(createListingSchema()),
		defaultValues: { ...EMPTY_VALUES, placeId: user.place?.id ?? "" },
		mode: "onSubmit",
		reValidateMode: "onChange",
		// focusFirstError also scrolls to fields that aren't text inputs
		shouldFocusError: false,
	});

	// A typed place without a picked result leaves placeId empty, so the form doesn't see it
	const hasChanges = form.formState.isDirty || placeQuery !== initialPlaceQuery;
	// Set when the screen may close (created, changes discarded)
	const [isLeaving, setIsLeaving] = useState(false);

	// Closing with X, the iOS swipe or Android back asks first when something was entered
	const disablePrevention = usePreventRemove(hasChanges && !isLeaving, ({ repeat }) => {
		Alert.alert("Angebot verwerfen?", "Deine Eingaben gehen verloren.", [
			{ text: "Weiter bearbeiten", style: "cancel" },
			{
				text: "Verwerfen",
				style: "destructive",
				onPress: () => {
					setIsLeaving(true);
					// Turns the prevention off and closes the screen
					repeat();
				},
			},
		]);
	});

	function handleSubmit() {
		if (!isOnline || createListing.isPending) return;

		void form.handleSubmit(onValid, (errors) =>
			focusFirstError((name) => errors[name]?.message),
		)();
	}

	function onValid(values: ListingFormValues) {
		createListing.mutate(values, {
			onSuccess: (listing) => {
				// Close without asking, then open the new listing on the screen below
				setIsLeaving(true);
				disablePrevention();
				router.back();
				router.push(`/listings/${listing.id}`);
			},
		});
	}

	return (
		<View className="flex-1 bg-background">
			{/* In the header, so it's always reachable (not under the keyboard or the place results) */}
			<Stack.Screen
				options={{
					headerRight: () => (
						<HeaderSaveButton
							label="Erstellen"
							onPress={handleSubmit}
							disabled={!isOnline}
							busy={createListing.isPending}
						/>
					),
				}}
			/>
			<KeyboardAwareScrollView
				{...scrollProps}
				className="flex-1 bg-background"
				contentContainerClassName="gap-4 p-6"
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
			</KeyboardAwareScrollView>
			<OfflineBanner header="opaque" />
		</View>
	);
}
