import { formatPlace } from "@food-swap/shared/places";
import { createListingSchema, type ListingFormValues } from "@food-swap/shared/schemas/listing";
import type { Place } from "@food-swap/shared/types";
import { zodResolver } from "@hookform/resolvers/zod";
import { Stack, usePreventRemove, useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { ActivityIndicator, Alert, Keyboard, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import { EndDatePicker } from "@/components/EndDatePicker";
import { FormField } from "@/components/FormField";
import { HeaderSubmitButton } from "@/components/HeaderSubmitButton";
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
	const { data: user, isLoading, failureCount } = useCurrentUser();
	const mutedForeground = useThemeColor("--muted-foreground");

	// Only during the first try: when it fails or the app is offline, the form opens right away,
	// without the place, instead of waiting for the retries
	if (isLoading && failureCount === 0) {
		return (
			<View className="flex-1 items-center justify-center bg-background">
				<ActivityIndicator size="large" color={mutedForeground} />
			</View>
		);
	}

	// Mounted after the first try, so the form starts with the profile's place, like on the web
	return <NewListingForm initialPlace={user?.place ?? null} />;
}

function NewListingForm({ initialPlace }: { initialPlace: Place | null }) {
	const initialPlaceQuery = initialPlace ? formatPlace(initialPlace) : "";
	const [place, setPlace] = useState(initialPlace);
	const [placeQuery, setPlaceQuery] = useState(initialPlaceQuery);
	const router = useRouter();
	const isOnline = useIsOnline();
	const createListing = useCreateListing();
	const categoriesQuery = useCategories();
	const tagsQuery = useTags();
	const categories = categoriesQuery.data ?? [];
	const tags = tagsQuery.data ?? [];
	const { scrollProps, fieldProps, inputRef, focusFirstError, scrollToTop } =
		useFirstErrorFocus(LABELS);
	const form = useForm<ListingFormValues>({
		resolver: zodResolver(createListingSchema()),
		defaultValues: { ...EMPTY_VALUES, placeId: initialPlace?.id ?? "" },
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

	function retryLoading() {
		if (categoriesQuery.isError) void categoriesQuery.refetch();
		if (tagsQuery.isError) void tagsQuery.refetch();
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
			// The error shows at the top, which may be scrolled out of view
			onError: scrollToTop,
		});
	}

	return (
		<View className="flex-1 bg-background">
			{/* In the header, so it's always reachable (not under the keyboard or the place results) */}
			<Stack.Screen
				options={{
					headerRight: () => (
						<HeaderSubmitButton
							label="Erstellen"
							onPress={handleSubmit}
							// Kategorie is required, so the form can't be valid without categories
							disabled={!isOnline || categories.length === 0}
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
				{isOnline && createListing.isError && (
					<ServerErrorNotice message="Das Angebot konnte nicht erstellt werden. Bitte versuche es später noch mal." />
				)}
				{(categoriesQuery.isError || tagsQuery.isError) && (
					<ServerErrorNotice message="Teile des Formulars konnten nicht geladen werden.">
						<Button
							variant="outline"
							className="self-start"
							disabled={categoriesQuery.isFetching || tagsQuery.isFetching}
							onPress={retryLoading}
						>
							<Text>Erneut versuchen</Text>
						</Button>
					</ServerErrorNotice>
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
						render={({ field, fieldState }) =>
							// Like the tags: a short text instead of an empty select
							categories.length === 0 ? (
								<FormField label={LABELS.categoryId}>
									<Text variant="muted">
										{categoriesQuery.isError
											? "Kategorien konnten nicht geladen werden."
											: "Kategorien werden geladen …"}
									</Text>
								</FormField>
							) : (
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
							)
						}
					/>
				</View>
				<Controller
					name="tagIds"
					control={form.control}
					render={({ field }) => (
						<FormField label="Tags">
							{tagsQuery.isPending ? (
								<Text variant="muted">Tags werden geladen …</Text>
							) : tags.length === 0 && tagsQuery.isError ? (
								<Text variant="muted">Tags konnten nicht geladen werden.</Text>
							) : (
								<TagSelect
									tags={tags}
									value={field.value}
									onChange={field.onChange}
								/>
							)}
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
			</KeyboardAwareScrollView>
			<OfflineBanner header="opaque" />
		</View>
	);
}
