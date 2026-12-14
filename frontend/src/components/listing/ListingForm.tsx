"use client";

import { createListingSchema, type ListingFormValues } from "@food-swap/shared/schemas/listing";
import type { Category, Place, Tag } from "@food-swap/shared/types";
import { zodResolver } from "@hookform/resolvers/zod";
import { cn } from "cn";
import { useT } from "next-i18next/client";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";

import PlaceCombobox from "@/components/places/PlaceCombobox";
import { Button } from "@/components/ui/button";
import {
	Field,
	FieldError,
	FieldGroup,
	FieldLabel,
	FieldLegend,
	FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { FormPhoto } from "@/lib/photos";
import type { FormState } from "@/lib/types/common.types";
import { applyServerErrors } from "@/utils/form";

import EndDatePicker from "./EndDatePicker";
import PhotoField from "./PhotoField";
import TagSelect from "./TagSelect";

type Props = {
	action: (values: ListingFormValues, photos: FormPhoto[]) => Promise<FormState>;
	categories: Category[];
	tags: Tag[];
	defaultValues?: ListingFormValues;
	defaultPhotos?: FormPhoto[];
	defaultPlace?: Place | null;
	submitLabel?: string;
	focusHeading?: boolean;
	heading?: string;
	twoColumns?: boolean;
	children?: ReactNode;
};

// FieldGroup's container query disables subgrid, hence @container-normal
const columnClassName = "lg:row-span-4 lg:grid lg:grid-rows-subgrid lg:@container-normal";

const emptyValues = {
	title: "",
	description: "",
	placeId: "",
	categoryId: "",
	tagIds: [],
	endDate: "",
};

export default function ListingForm({
	action,
	categories,
	tags,
	defaultValues,
	defaultPhotos = [],
	defaultPlace,
	submitLabel,
	focusHeading,
	heading,
	twoColumns = false,
	children,
}: Props) {
	const { t } = useT();
	const formRef = useRef<HTMLFormElement>(null);
	const [photos, setPhotos] = useState(defaultPhotos);

	const form = useForm<ListingFormValues>({
		resolver: zodResolver(createListingSchema(defaultValues?.endDate)),
		defaultValues: defaultValues ?? { ...emptyValues, placeId: defaultPlace?.id ?? "" },
		mode: "onSubmit",
		reValidateMode: "onChange",
	});

	useEffect(() => {
		if (!focusHeading) return;
		formRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
		(document.getElementById("listing-form-heading") as HTMLHeadingElement | null)?.focus({
			preventScroll: true,
		});
	}, [focusHeading, form]);

	async function handleSubmit(values: ListingFormValues) {
		const result = await action(values, photos);
		applyServerErrors(form.setError, result);
	}

	return (
		<form
			className="my-4"
			noValidate
			onSubmit={form.handleSubmit(handleSubmit)}
			ref={formRef}
			aria-labelledby={heading ? "listing-form-heading" : undefined}
		>
			{heading && (
				<h2 id="listing-form-heading" tabIndex={-1} className="mb-4 text-h3 outline-none">
					{heading}
				</h2>
			)}
			<div
				className={cn(
					"flex flex-col gap-5",
					twoColumns &&
						"lg:grid lg:grid-cols-[3fr_2fr] lg:grid-rows-[repeat(4,auto)] lg:gap-x-8",
				)}
			>
				<FieldGroup className={cn(twoColumns && columnClassName)}>
					<Controller
						name="title"
						control={form.control}
						render={({ field, fieldState }) => (
							<Field data-invalid={fieldState.invalid}>
								<FieldLabel htmlFor="title">{t("listings.form.title")}</FieldLabel>
								<Input
									{...field}
									id="title"
									type="text"
									placeholder={t("listings.form.titlePlaceholder")}
									required
									aria-invalid={fieldState.invalid}
									aria-describedby={
										fieldState.invalid ? "title-error" : undefined
									}
								/>
								<FieldError id="title-error" errors={[fieldState.error]} />
							</Field>
						)}
					/>
					<Controller
						name="description"
						control={form.control}
						render={({ field, fieldState }) => (
							<Field data-invalid={fieldState.invalid}>
								<FieldLabel htmlFor="description">
									{t("listings.form.description")}
								</FieldLabel>
								<Textarea
									{...field}
									id="description"
									placeholder={t("listings.form.descriptionPlaceholder")}
									rows={5}
									className={cn(twoColumns && "lg:flex-1")}
									required
									aria-invalid={fieldState.invalid}
									aria-describedby={
										fieldState.invalid ? "description-error" : undefined
									}
								/>
								<FieldError id="description-error" errors={[fieldState.error]} />
							</Field>
						)}
					/>
					<PhotoField
						photos={photos}
						onChange={setPhotos}
						submitCount={form.formState.submitCount}
					/>
					<Controller
						name="placeId"
						control={form.control}
						render={({ field, fieldState }) => (
							<Field data-invalid={fieldState.invalid}>
								<FieldLabel htmlFor="placeId">{t("places.label")}</FieldLabel>
								<PlaceCombobox
									ref={field.ref}
									id="placeId"
									name={field.name}
									defaultPlace={defaultPlace}
									withPostalCode
									aria-invalid={fieldState.invalid}
									aria-describedby={
										fieldState.invalid ? "placeId-error" : undefined
									}
									onPlaceChange={(place) => field.onChange(place?.id ?? "")}
								/>
								<FieldError id="placeId-error" errors={[fieldState.error]} />
							</Field>
						)}
					/>
				</FieldGroup>
				<FieldGroup className={cn(twoColumns && columnClassName)}>
					<Controller
						name="categoryId"
						control={form.control}
						render={({ field, fieldState }) => (
							<Field data-invalid={fieldState.invalid}>
								<FieldLabel htmlFor="categoryId">
									{t("listings.form.category")}
								</FieldLabel>
								<Select
									name={field.name}
									value={field.value}
									onValueChange={field.onChange}
								>
									<SelectTrigger
										ref={field.ref}
										id="categoryId"
										className="w-full"
										onBlur={field.onBlur}
										aria-invalid={fieldState.invalid}
										aria-describedby={
											fieldState.invalid ? "categoryId-error" : undefined
										}
									>
										<SelectValue
											placeholder={t("listings.filter.chooseCategory")}
										/>
									</SelectTrigger>
									<SelectContent>
										{categories.map((category) => (
											<SelectItem
												key={category.id}
												value={String(category.id)}
											>
												{category.name}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
								<FieldError id="categoryId-error" errors={[fieldState.error]} />
							</Field>
						)}
					/>
					<Controller
						name="tagIds"
						control={form.control}
						render={({ field }) => (
							<FieldSet>
								<FieldLegend variant="label">
									{t("listings.tags.label")}
								</FieldLegend>
								<TagSelect
									tags={tags}
									value={field.value}
									onChange={field.onChange}
								/>
							</FieldSet>
						)}
					/>
					<Controller
						name="type"
						control={form.control}
						render={({ field, fieldState }) => (
							<FieldSet data-invalid={fieldState.invalid}>
								<FieldLegend variant="label">{t("listings.form.type")}</FieldLegend>
								<RadioGroup
									name={field.name}
									value={field.value ?? ""}
									onValueChange={field.onChange}
									aria-invalid={fieldState.invalid}
									aria-describedby={fieldState.invalid ? "type-error" : undefined}
									className="auto-cols-max grid-flow-col gap-6"
								>
									<Field orientation="horizontal">
										<RadioGroupItem
											ref={field.ref}
											value="swap"
											id="type-swap"
										/>
										<FieldLabel htmlFor="type-swap">
											{t("listings.form.typeSwap")}
										</FieldLabel>
									</Field>
									<Field orientation="horizontal">
										<RadioGroupItem value="giveaway" id="type-giveaway" />
										<FieldLabel htmlFor="type-giveaway">
											{t("listings.form.typeGiveaway")}
										</FieldLabel>
									</Field>
								</RadioGroup>
								<FieldError id="type-error" errors={[fieldState.error]} />
							</FieldSet>
						)}
					/>
					<Controller
						name="endDate"
						control={form.control}
						render={({ field, fieldState }) => (
							<Field data-invalid={fieldState.invalid}>
								<FieldLabel id="endDate-label" htmlFor="endDate">
									{t("listings.form.endDate")}
								</FieldLabel>
								<EndDatePicker
									ref={field.ref}
									id="endDate"
									aria-labelledby="endDate-label endDate"
									value={field.value}
									onChange={field.onChange}
									aria-invalid={fieldState.invalid}
									aria-describedby={
										fieldState.invalid ? "endDate-error" : undefined
									}
								/>
								<FieldError id="endDate-error" errors={[fieldState.error]} />
							</Field>
						)}
					/>
				</FieldGroup>
			</div>
			<FieldError className="mt-4" errors={[form.formState.errors.root]} />
			<div className="mt-6 flex flex-col items-start gap-2 lg:flex-row lg:items-center">
				{/* Stays disabled after saving: the form closes or the page changes, and a second click would save again */}
				<Button
					type="submit"
					disabled={form.formState.isSubmitting || form.formState.isSubmitSuccessful}
				>
					{submitLabel ?? t("listings.form.create")}
				</Button>
				{children}
			</div>
		</form>
	);
}
