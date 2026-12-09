import { z } from "zod";

import { validateEndDate } from "../endDate.ts";
import { MISSING_PLACE_MESSAGE } from "../messages.ts";

// Limits of a listing; the backend checks the same
export const TITLE_MAX_LENGTH = 100;
export const DESCRIPTION_MAX_LENGTH = 2000;
export const LISTING_IMAGES_MAX = 3;
/** Largest uploaded photo in bytes; photos are compressed on the device to far less. */
export const LISTING_IMAGE_MAX_BYTES = 1024 * 1024;
/** Longest side of an uploaded photo in pixels; larger photos are made smaller before the upload. */
export const LISTING_PHOTO_MAX_SIDE = 1200;
/** JPEG quality of a compressed photo; about 150–250 KB for a phone photo at the longest side above. */
export const LISTING_PHOTO_JPEG_QUALITY = 0.7;

/** Longest search term: as long as a listing title, so a whole title can be searched. */
export const SEARCH_TERM_MAX_LENGTH = TITLE_MAX_LENGTH;

export function createListingSchema(originalEndDate?: string) {
	return z.object({
		title: z
			.string()
			.trim()
			.min(1, "Bitte gib einen Namen ein.")
			.max(
				TITLE_MAX_LENGTH,
				`Der Name darf höchstens ${TITLE_MAX_LENGTH} Zeichen lang sein.`,
			),
		description: z
			.string()
			.trim()
			.min(1, "Bitte gib eine Beschreibung ein.")
			.max(
				DESCRIPTION_MAX_LENGTH,
				`Die Beschreibung darf höchstens ${DESCRIPTION_MAX_LENGTH} Zeichen lang sein.`,
			),
		placeId: z.string().min(1, MISSING_PLACE_MESSAGE),
		categoryId: z.string().min(1, "Bitte wähle eine Kategorie."),
		type: z.enum(
			["swap", "giveaway"],
			"Bitte wähle, ob du tauschen oder verschenken möchtest.",
		),
		tagIds: z.array(z.string()),
		endDate: z.string().superRefine((value, context) => {
			if (value === originalEndDate) return;

			const result = validateEndDate(value);
			if (!result.ok) context.addIssue({ code: "custom", message: result.error });
		}),
	});
}

export type ListingFormValues = z.infer<ReturnType<typeof createListingSchema>>;
