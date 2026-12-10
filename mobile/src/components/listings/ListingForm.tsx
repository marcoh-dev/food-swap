import { formatPlace } from "@food-swap/shared/places";
import { createListingSchema, type ListingFormValues } from "@food-swap/shared/schemas/listing";
import type { ListingResponse, Place } from "@food-swap/shared/types";
import { zodResolver } from "@hookform/resolvers/zod";
import { Stack, usePreventRemove } from "expo-router";
import { useState } from "react";
import { Controller, type DefaultValues, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Alert, Keyboard, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import { EndDatePicker } from "@/components/EndDatePicker";
import { FormField } from "@/components/FormField";
import { HeaderSubmitButton } from "@/components/HeaderSubmitButton";
import { PhotoField } from "@/components/listings/PhotoField";
import { OfflineBanner } from "@/components/OfflineBanner";
import { PlacePicker } from "@/components/PlacePicker";
import { RadioGroup } from "@/components/RadioGroup";
import { Select } from "@/components/Select";
import { ServerErrorNotice } from "@/components/ServerErrorNotice";
import { TagSelect } from "@/components/TagSelect";
import { TextField } from "@/components/TextField";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useCategories } from "@/hooks/useCategories";
import { useFirstErrorFocus } from "@/hooks/useFirstErrorFocus";
import { useIsOnline } from "@/hooks/useIsOnline";
import { useTags } from "@/hooks/useTags";
import { discardPhoto, type FormPhoto } from "@/lib/photos";

type Props = {
	defaultValues: DefaultValues<ListingFormValues>;
	defaultPlace: Place | null;
	originalEndDate?: string;
	submitLabel: string;
	discardTitle: string;
	discardMessage: string;
	errorMessage: string;
	/** The listing's saved photos when editing. */
	defaultPhotos?: FormPhoto[];
	/** Gets the photos too: the saved ones that stay and the new ones. */
	onSubmit: (values: ListingFormValues, photos: FormPhoto[]) => Promise<ListingResponse>;
	onSaved: (listing: ListingResponse) => void;
	isSaving: boolean;
	isError: boolean;
};

export function ListingForm({
	defaultValues,
	defaultPlace,
	originalEndDate,
	submitLabel,
	discardTitle,
	discardMessage,
	errorMessage,
	defaultPhotos = [],
	onSubmit,
	onSaved,
	isSaving,
	isError,
}: Props) {
	const { t } = useTranslation();
	const labels = {
		title: t("listings.form.title"),
		description: t("listings.form.description"),
		placeId: t("places.label"),
		categoryId: t("listings.form.category"),
		type: t("listings.form.type"),
		endDate: t("listings.form.endDate"),
	};
	const isOnline = useIsOnline();
	const categoriesQuery = useCategories();
	const tagsQuery = useTags();
	const categories = categoriesQuery.data ?? [];
	const tags = tagsQuery.data ?? [];
	const initialPlaceQuery = defaultPlace ? formatPlace(defaultPlace) : "";

	const [place, setPlace] = useState(defaultPlace);
	const [placeQuery, setPlaceQuery] = useState(initialPlaceQuery);
	// Kept from the first render, so changes are compared with the photos the form started with
	const [initialPhotos] = useState(defaultPhotos);
	const [photos, setPhotos] = useState(initialPhotos);

	const { scrollProps, fieldProps, inputRef, focusFirstError, scrollToTop } =
		useFirstErrorFocus(labels);
	const form = useForm<ListingFormValues>({
		resolver: zodResolver(createListingSchema(originalEndDate)),
		defaultValues,
		mode: "onSubmit",
		reValidateMode: "onChange",
		// focusFirstError also scrolls to fields that aren't text inputs
		shouldFocusError: false,
	});

	// A typed place without a picked result leaves placeId empty, so the form doesn't see it
	const hasChanges =
		form.formState.isDirty ||
		placeQuery !== initialPlaceQuery ||
		photos.length !== initialPhotos.length ||
		photos.some((photo, i) => photo !== initialPhotos[i]);
	// Set when the screen may close (saved, changes discarded)
	const [isLeaving, setIsLeaving] = useState(false);

	// Closing with X, the iOS swipe or Android back asks first when something was entered
	const disablePrevention = usePreventRemove(hasChanges && !isLeaving, ({ repeat }) => {
		Alert.alert(discardTitle, discardMessage, [
			{ text: t("listings.form.keepEditing"), style: "cancel" },
			{
				text: t("listings.form.discard"),
				style: "destructive",
				onPress: () => {
					photos.forEach(discardPhoto);
					setIsLeaving(true);
					// Turns the prevention off and closes the screen
					repeat();
				},
			},
		]);
	});

	async function onValid(values: ListingFormValues) {
		try {
			const listing = await onSubmit(values, photos);
			// Close without asking; the screen decides where to go next
			setIsLeaving(true);
			disablePrevention();
			onSaved(listing);
		} catch {
			// The error shows at the top, which may be scrolled out of view
			scrollToTop();
		}
	}

	function handleSubmit() {
		if (!isOnline || isSaving) return;

		void form.handleSubmit(onValid, (errors) =>
			focusFirstError((name) => errors[name]?.message),
		)();
	}

	function retryLoading() {
		if (categoriesQuery.isError) void categoriesQuery.refetch();
		if (tagsQuery.isError) void tagsQuery.refetch();
	}

	return (
		<View className="flex-1 bg-background">
			{/* In the header, so it's always reachable (not under the keyboard or the place results) */}
			<Stack.Screen
				options={{
					headerRight: () => (
						<HeaderSubmitButton
							label={submitLabel}
							onPress={handleSubmit}
							// Kategorie is required, so the form can't be valid without categories
							disabled={!isOnline || categories.length === 0}
							busy={isSaving}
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
				{isOnline && isError && <ServerErrorNotice message={errorMessage} />}
				{(categoriesQuery.isError || tagsQuery.isError) && (
					<ServerErrorNotice message={t("listings.form.partsLoadError")}>
						<Button
							variant="outline"
							className="self-start"
							disabled={categoriesQuery.isFetching || tagsQuery.isFetching}
							onPress={retryLoading}
						>
							<Text>{t("common.retry")}</Text>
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
								label={labels.title}
								placeholder={t("listings.form.titlePlaceholder")}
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
								label={labels.description}
								placeholder={t("listings.form.descriptionPlaceholder")}
								multiline={true}
								value={field.value}
								onChangeText={field.onChange}
								onBlur={field.onBlur}
								error={fieldState.error?.message}
							/>
						)}
					/>
				</View>
				<PhotoField
					photos={photos}
					onChange={setPhotos}
					submitCount={form.formState.submitCount}
				/>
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
								<FormField label={labels.categoryId}>
									<Text variant="muted">
										{categoriesQuery.isError
											? t("listings.form.categoriesLoadError")
											: t("listings.form.categoriesLoading")}
									</Text>
								</FormField>
							) : (
								<Select
									label={labels.categoryId}
									placeholder={t("listings.filter.chooseCategory")}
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
						<FormField label={t("listings.tags.label")}>
							{tagsQuery.isPending ? (
								<Text variant="muted">{t("listings.form.tagsLoading")}</Text>
							) : tags.length === 0 && tagsQuery.isError ? (
								<Text variant="muted">{t("listings.form.tagsLoadError")}</Text>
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
								label={labels.type}
								options={[
									{ value: "swap", label: t("listings.form.typeSwap") },
									{ value: "giveaway", label: t("listings.form.typeGiveaway") },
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
								label={labels.endDate}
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
