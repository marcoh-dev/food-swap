"use client";

import { formatPlace } from "@food-swap/shared/places";
import {
	PROFILE_NAME_HINT,
	profileSchema,
	type ProfileValues,
} from "@food-swap/shared/schemas/user";
import type { Place } from "@food-swap/shared/types";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";

import { updateUserAction } from "@/app/actions";
import PlaceCombobox from "@/components/places/PlaceCombobox";
import { showToast } from "@/components/shared/Toast";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { applyServerErrors } from "@/utils/form";

import { useCloseProfileEdit } from "./ProfileEditCollapsible";

export function UserUpdate({
	currentName,
	currentPlace,
}: {
	currentName?: string;
	currentPlace?: Place | null;
}) {
	const form = useForm<ProfileValues>({
		resolver: zodResolver(profileSchema),
		defaultValues: {
			name: currentName ?? "",
			placeId: currentPlace?.id ?? "",
			placeQuery: currentPlace ? formatPlace(currentPlace) : "",
		},
		mode: "onSubmit",
		reValidateMode: "onChange",
	});
	const closeProfileEdit = useCloseProfileEdit();

	function handlePlaceQueryChange(query: string) {
		// shouldDirty: typed text counts as a change (enables "Speichern"), like the name
		form.setValue("placeQuery", query, { shouldDirty: true });
		if (form.formState.isSubmitted) form.trigger("placeId");
	}

	async function handleSubmit(values: ProfileValues) {
		const result = await updateUserAction(values);
		if (result.error || result.fieldErrors) {
			applyServerErrors(form.setError, result);
			return;
		}
		closeProfileEdit();
		showToast("profile-saved");
	}

	return (
		<section className="mt-2">
			<form className="my-1" noValidate onSubmit={form.handleSubmit(handleSubmit)}>
				<FieldGroup>
					<Controller
						name="name"
						control={form.control}
						render={({ field, fieldState }) => (
							<Field data-invalid={fieldState.invalid}>
								<FieldLabel htmlFor="name">Profilname</FieldLabel>
								<Input
									{...field}
									id="name"
									type="text"
									placeholder="z. B. Tomato"
									aria-invalid={fieldState.invalid}
									aria-describedby={
										fieldState.invalid ? "name-hint name-error" : "name-hint"
									}
								/>
								<FieldDescription id="name-hint">
									{PROFILE_NAME_HINT}
								</FieldDescription>
								<FieldError id="name-error" errors={[fieldState.error]} />
							</Field>
						)}
					/>
					<Controller
						name="placeId"
						control={form.control}
						render={({ field, fieldState }) => (
							<Field data-invalid={fieldState.invalid}>
								<FieldLabel htmlFor="placeId">Ort</FieldLabel>
								<PlaceCombobox
									ref={field.ref}
									id="placeId"
									name={field.name}
									defaultPlace={currentPlace}
									placeholder="PLZ oder Ort"
									withPostalCode
									aria-invalid={fieldState.invalid}
									aria-describedby={
										fieldState.invalid
											? "placeId-hint placeId-error"
											: "placeId-hint"
									}
									onPlaceChange={(place) => field.onChange(place?.id ?? "")}
									onQueryChange={handlePlaceQueryChange}
								/>
								<FieldDescription id="placeId-hint">
									Wird beim Erstellen eines Angebots vorausgefüllt. Nur für dich
									sichtbar.
								</FieldDescription>
								<FieldError id="placeId-error" errors={[fieldState.error]} />
							</Field>
						)}
					/>
				</FieldGroup>

				<FieldError className="mt-3" errors={[form.formState.errors.root]} />

				<div className="mt-5 flex gap-2">
					<Button
						type="submit"
						disabled={!form.formState.isDirty || form.formState.isSubmitting}
					>
						Speichern
					</Button>
					<Button
						type="button"
						variant="outline"
						onClick={closeProfileEdit}
						disabled={form.formState.isSubmitting}
					>
						Abbrechen
					</Button>
				</div>
			</form>
		</section>
	);
}
