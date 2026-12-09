"use client";

import { getBerlinDay } from "@food-swap/shared/dates";
import { resolveImageUrl } from "@food-swap/shared/images";
import type { ListingFormValues } from "@food-swap/shared/schemas/listing";
import type { Category, ListingResponse, ListingStatus, Tag } from "@food-swap/shared/types";
import { PencilIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { deleteListingAction, updateListingAction, updateListingStatusAction } from "@/app/actions";
import ListingForm from "@/components/listing/ListingForm";
import { showToast } from "@/components/shared/Toast";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { env } from "@/env";
import { saveListingPhotos } from "@/lib/listingPhotos";
import type { FormPhoto } from "@/lib/photos";

import ListingStatusMenu from "./ListingStatusMenu";

export default function ListingActions({
	listing,
	categories,
	tags,
	isEditingInList = false,
	initialEditing = false,
	layout = "grid",
}: {
	listing: ListingResponse;
	categories: Category[];
	tags: Tag[];
	isEditingInList?: boolean;
	initialEditing?: boolean;
	layout?: "list" | "grid";
}) {
	const [isEditing, setIsEditing] = useState(initialEditing);
	const [errorMessage, setErrorMessage] = useState<string | null>(null);
	const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

	const savedPhotos: FormPhoto[] = listing.images.map((image) => ({
		key: image.id,
		url: resolveImageUrl(image.url, env.NEXT_PUBLIC_FOODSWAP_API_URL),
		imageId: image.id,
	}));

	function scrollToImage() {
		document
			.getElementById("listing-image")
			?.scrollIntoView({ block: "start", behavior: "smooth" });
	}

	async function handleUpdate(values: ListingFormValues, photos: FormPhoto[]) {
		const result = await updateListingAction(listing.id, values);
		if (result.error || result.fieldErrors) return result;

		const allPhotosSaved = await saveListingPhotos(listing.id, photos, savedPhotos);
		setIsEditing(false);
		scrollToImage();
		showToast("listing-saved");
		if (!allPhotosSaved) showToast("listing-photo-error");

		return result;
	}

	function handleCancel() {
		setErrorMessage(null);
		setIsEditing(false);
		scrollToImage();
	}

	function handleDelete() {
		// In a list (profile) stay on the same page, otherwise go to all listings
		const redirectTo = isEditingInList
			? `${window.location.pathname}${window.location.search}`
			: undefined;
		deleteListingAction(listing.id, redirectTo);
	}

	async function handleStatusChange(targetStatus: ListingStatus) {
		const result = await updateListingStatusAction(listing.id, targetStatus);

		if (result.error) {
			setErrorMessage(result.error);
			return;
		}

		setErrorMessage(null);
	}

	if (isEditing) {
		return (
			<div>
				<ListingForm
					action={handleUpdate}
					categories={categories}
					tags={tags}
					defaultValues={{
						title: listing.title,
						description: listing.description,
						placeId: listing.place.id,
						categoryId: listing.category?.id ?? "",
						type: listing.type,
						tagIds: listing.tags.map((tag) => tag.id),
						endDate: getBerlinDay(new Date(listing.endDate)),
					}}
					defaultPhotos={savedPhotos}
					defaultPlace={listing.place}
					submitLabel="Speichern"
					heading="Angebot bearbeiten"
					focusHeading
				/>

				<Button
					type="button"
					variant="ghost"
					onClick={handleCancel}
					className="w-full rounded-lg px-3 py-2"
				>
					Abbrechen
				</Button>
			</div>
		);
	}

	return (
		<div className="flex flex-col gap-3">
			<div className="flex gap-2">
				{isEditingInList ? (
					<Button variant="secondary" asChild>
						<Link href={`/listings/${listing.id}?edit=true`}>
							<PencilIcon className="size-4" aria-hidden="true" />
							<span
								className={
									layout === "list"
										? "sr-only sm:not-sr-only"
										: "sr-only md:not-sr-only"
								}
							>
								Bearbeiten
							</span>
						</Link>
					</Button>
				) : (
					<Button variant="secondary" onClick={() => setIsEditing(true)}>
						<PencilIcon className="size-4" aria-hidden="true" />
						Bearbeiten
					</Button>
				)}

				<ListingStatusMenu
					status={listing.status}
					onStatusChange={handleStatusChange}
					onDeleteClick={() => setIsDeleteDialogOpen(true)}
				/>
			</div>

			{errorMessage && (
				<p role="alert" className="text-destructive">
					{errorMessage}
				</p>
			)}

			<AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Angebot wirklich löschen?</AlertDialogTitle>
						<AlertDialogDescription>
							Dieser Schritt kann nicht rückgängig gemacht werden.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Abbrechen</AlertDialogCancel>
						<AlertDialogAction variant="destructive" onClick={handleDelete}>
							Endgültig löschen
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</div>
	);
}
