import {
	deleteListingPhotoAction,
	reorderListingPhotosAction,
	uploadListingPhotoAction,
} from "@/app/actions";
import type { FormPhoto } from "@/lib/photos";

/**
 * Saves the form's photos once the listing is saved: deletes the saved photos that were removed,
 * uploads the new ones (the backend adds each last), then saves the form's order if the backend's
 * differs. Returns false if a photo or the order failed; the rest are still saved.
 */
export async function saveListingPhotos(
	listingId: string,
	photos: FormPhoto[],
	savedPhotos: FormPhoto[] = [],
) {
	const kept = new Set(photos.map((photo) => photo.imageId));
	// The backend's order as it changes: kept photos as before, new ones added last
	const backendOrder: string[] = [];
	// A new photo's form key → its image ID once uploaded
	const uploaded = new Map<string, string>();
	let allSaved = true;

	// First, so the removed photos free their slots for the new ones
	for (const { imageId } of savedPhotos) {
		if (!imageId) continue;
		if (kept.has(imageId)) {
			backendOrder.push(imageId);
			continue;
		}
		const result = await deleteListingPhotoAction(listingId, imageId);
		if (result.error) {
			allSaved = false;
			backendOrder.push(imageId);
		}
	}

	for (const { key, file } of photos) {
		if (!file) continue;
		const formData = new FormData();
		formData.append("image", file, "photo.jpg");
		const { data: image } = await uploadListingPhotoAction(listingId, formData);
		if (!image) {
			allSaved = false;
			continue;
		}
		backendOrder.push(image.id);
		uploaded.set(key, image.id);
	}

	// The form's order without failed uploads, then photos that couldn't be deleted: the backend
	// only takes an order with all of them
	const inForm = photos.flatMap((photo) => {
		const imageId = photo.imageId ?? uploaded.get(photo.key);
		return imageId ? [imageId] : [];
	});
	const order = [...inForm, ...backendOrder.filter((imageId) => !inForm.includes(imageId))];
	if (order.some((imageId, i) => imageId !== backendOrder[i])) {
		const result = await reorderListingPhotosAction(listingId, order);
		if (result.error) allSaved = false;
	}

	return allSaved;
}
