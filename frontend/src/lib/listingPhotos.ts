import { deleteListingPhotoAction, uploadListingPhotoAction } from "@/app/actions";
import type { FormPhoto } from "@/lib/photos";

/**
 * Saves the form's photos once the listing is saved: deletes the saved photos that were removed,
 * then uploads the new ones in their order (the backend adds each last). Returns false if a photo
 * failed.
 */
export async function saveListingPhotos(
	listingId: string,
	photos: FormPhoto[],
	savedPhotos: FormPhoto[] = [],
) {
	const kept = new Set(photos.map((photo) => photo.imageId));
	let allSaved = true;

	// First, so the removed photos free their slots for the new ones
	for (const { imageId } of savedPhotos) {
		if (!imageId || kept.has(imageId)) continue;
		const result = await deleteListingPhotoAction(listingId, imageId);
		if (result.error) allSaved = false;
	}

	for (const { file } of photos) {
		if (!file) continue;
		const formData = new FormData();
		formData.append("image", file, "photo.jpg");
		const result = await uploadListingPhotoAction(listingId, formData);
		if (result.error) allSaved = false;
	}

	return allSaved;
}
