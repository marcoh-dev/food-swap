import { LISTING_PHOTO_MAX_SIDE } from "@food-swap/shared/schemas/listing";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";

// About 150–250 KB for a phone photo at the longest side above
const JPEG_QUALITY = 0.7;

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
		const { uri: compressedUri, width, height } = await image.saveAsync({
			format: SaveFormat.JPEG,
			compress: JPEG_QUALITY,
		});
		return { uri: compressedUri, width, height };
	} finally {
		// Frees the decoded photo in native memory right away instead of when JS collects it
		image.release();
		context.release();
	}
}
