import { t } from "@food-swap/shared/i18n";
import {
	LISTING_PHOTO_JPEG_QUALITY,
	LISTING_PHOTO_MAX_SIDE,
} from "@food-swap/shared/schemas/listing";
import { File } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";

/** A photo in the listing form: already saved on the server (`imageId`) or a new local file. */
export type FormPhoto = { uri: string; imageId?: string };

/** Where a new photo comes from. */
export type PhotoSource = "library" | "camera";

/** The sources in the add sheet's order, with their labels. */
export const PHOTO_SOURCES: { source: PhotoSource; label: string }[] = [
	{ source: "library", label: t("listings.photos.fromLibrary") },
	{ source: "camera", label: t("listings.photos.takePhoto") },
];

/**
 * Makes a photo small for the upload: at most `LISTING_PHOTO_MAX_SIDE` on its longest side (small
 * photos keep their size), saved again as JPEG. Saving again drops the metadata, including the GPS
 * location; the rotation is applied to the pixels, so portrait photos stay portrait.
 */
export async function compressPhoto(uri: string) {
	const context = ImageManipulator.manipulate(uri, {
		maxWidth: LISTING_PHOTO_MAX_SIDE,
		maxHeight: LISTING_PHOTO_MAX_SIDE,
	});
	const image = await context.renderAsync();

	try {
		// Awaited here, so the photo is only freed once it's saved
		return await image.saveAsync({
			format: SaveFormat.JPEG,
			compress: LISTING_PHOTO_JPEG_QUALITY,
		});
	} finally {
		// Frees the decoded photo in native memory right away instead of when JS collects it
		image.release();
		context.release();
	}
}

/** Deletes a photo file the app made (the picker's copy, a compressed photo) once it's no longer needed. */
export function deletePhoto(uri: string) {
	try {
		new File(uri).delete();
	} catch {
		// Already gone; cleaning up must never stop a listing from being saved
	}
}

/** Deletes a new photo's local file; saved photos stay on the server until the form is saved. */
export function discardPhoto(photo: FormPhoto) {
	if (!photo.imageId) deletePhoto(photo.uri);
}
