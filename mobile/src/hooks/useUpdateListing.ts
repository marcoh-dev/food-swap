import type { ListingImage } from "@food-swap/shared/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
	deleteListingPhoto,
	listingQueryKey,
	LISTINGS_LIST_QUERY_KEY,
	reorderListingPhotos,
	updateListing,
	uploadListingPhoto,
} from "@/api/listings";
import { deletePhoto, type FormPhoto } from "@/lib/photos";
import { showToast } from "@/lib/toast";

/** What `updateListing` needs, plus the form's photos: saved ones that stay and new local files. */
type UpdateListingInput = Parameters<typeof updateListing>[0] & { photos: FormPhoto[] };

/**
 * Saves a listing, then its photos: saved photos no longer in the form are deleted, new ones
 * uploaded, then the form's order is saved if the backend's differs. A failed photo doesn't fail
 * the save, like when creating: the rest still go through and a toast says so. The new photos'
 * local files are deleted afterwards.
 */
async function updateListingWithPhotos({ photos, ...input }: UpdateListingInput) {
	const listing = await updateListing(input);
	const keptIds = new Set(photos.map((photo) => photo.imageId));
	// The photos in the backend's order: kept ones as before, new ones added last
	const images: ListingImage[] = [];
	const uploaded = new Map<string, ListingImage>();
	let failedPhotos = 0;

	for (const image of listing.images) {
		if (keptIds.has(image.id)) {
			images.push(image);
			continue;
		}
		try {
			await deleteListingPhoto(listing.id, image.id);
		} catch {
			failedPhotos++;
			images.push(image);
		}
	}
	for (const photo of photos.filter((photo) => !photo.imageId)) {
		try {
			const image = await uploadListingPhoto(listing.id, photo.uri);
			images.push(image);
			uploaded.set(photo.uri, image);
		} catch {
			failedPhotos++;
		} finally {
			// The listing is saved now, so a failed photo can't be sent again either
			deletePhoto(photo.uri);
		}
	}

	// The form's order without failed uploads, then photos that couldn't be deleted: the backend
	// only takes an order with all of them
	const inForm = photos.flatMap((photo) => {
		const image = photo.imageId
			? images.find((other) => other.id === photo.imageId)
			: uploaded.get(photo.uri);
		return image ? [image] : [];
	});
	const ordered = [...inForm, ...images.filter((image) => !inForm.includes(image))];
	let finalImages = images;
	if (ordered.some((image, i) => image !== images[i])) {
		try {
			await reorderListingPhotos(
				listing.id,
				ordered.map((image) => image.id),
			);
			finalImages = ordered;
		} catch {
			failedPhotos++;
		}
	}

	// The backend's answer still has the photos from before
	return { listing: { ...listing, images: finalImages }, failedPhotos };
}

export function useUpdateListing() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: updateListingWithPhotos,
		onSuccess: ({ listing, failedPhotos }) => {
			// The detail screen shows the saved listing right away, without loading it again
			queryClient.setQueryData(listingQueryKey(listing.id), listing);
			// The lists are loaded again: order, search and paging decide where it appears
			void queryClient.invalidateQueries({
				queryKey: LISTINGS_LIST_QUERY_KEY,
			});
			showToast("listing-saved");
			if (failedPhotos > 0) {
				showToast("listing-photo-error");
			}
		},
	});
}
