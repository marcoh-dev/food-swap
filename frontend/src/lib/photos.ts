import { t } from "@food-swap/shared/i18n";
import {
	LISTING_IMAGES_MAX,
	LISTING_PHOTO_JPEG_QUALITY,
	LISTING_PHOTO_MAX_SIDE,
} from "@food-swap/shared/schemas/listing";

/**
 * A photo in the listing form: saved on the server (`imageId`) or a new compressed `file`. `key`
 * tells photos apart, even when the same file is chosen twice.
 */
export type FormPhoto = { key: string; url: string; imageId?: string; file?: Blob };

let newPhotoCount = 0;

/** A key for a new photo; crypto.randomUUID would need HTTPS, which phones on the local network lack. */
export function newPhotoKey() {
	newPhotoCount += 1;
	return `new-${newPhotoCount}`;
}

/** The image types the backend accepts. */
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Size of a photo that fits into a square of `max` on its longest side; small photos keep their size. */
export function fitWithin(width: number, height: number, max: number) {
	const scale = Math.min(1, max / Math.max(width, height));
	return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/**
 * Keeps the chosen files that are images of an allowed type and fit into the free slots, in the
 * chosen order. `error` says why files were left out.
 */
export function checkChosenFiles(files: File[], spaceLeft: number) {
	const images = files.filter((file) => PHOTO_TYPES.includes(file.type));
	const error =
		images.length < files.length
			? t("listings.photos.wrongType")
			: images.length > spaceLeft
				? t("listings.photos.tooMany", { max: LISTING_IMAGES_MAX })
				: undefined;
	return { files: images.slice(0, Math.max(spaceLeft, 0)), error };
}

/**
 * Makes a photo small for the upload, like the app: at most `LISTING_PHOTO_MAX_SIDE` on its longest
 * side, saved again as JPEG. Saving again drops the metadata, including the GPS location; the
 * rotation is applied to the pixels, so portrait photos stay portrait.
 */
export async function compressPhoto(file: File) {
	const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
	const { width, height } = fitWithin(bitmap.width, bitmap.height, LISTING_PHOTO_MAX_SIDE);

	const canvas = document.createElement("canvas");
	canvas.width = width;
	canvas.height = height;
	const context = canvas.getContext("2d");
	if (!context) throw new Error("Canvas is not supported.");
	context.drawImage(bitmap, 0, 0, width, height);
	bitmap.close();

	return new Promise<Blob>((resolve, reject) => {
		canvas.toBlob(
			(blob) => (blob ? resolve(blob) : reject(new Error("The photo could not be saved."))),
			"image/jpeg",
			LISTING_PHOTO_JPEG_QUALITY,
		);
	});
}

/** Reads a photo as a data URL for its preview; unlike an object URL, it needs no freeing. */
export function toDataUrl(blob: Blob) {
	return new Promise<string>((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => resolve(reader.result as string);
		reader.onerror = () => reject(reader.error);
		reader.readAsDataURL(blob);
	});
}
