import { z } from "zod";

import { validateEndDate } from "../endDate.ts";
import { MISSING_PLACE_MESSAGE } from "../messages.ts";

// Limits of a listing; the backend checks the same
export const TITLE_MAX_LENGTH = 100;
export const DESCRIPTION_MAX_LENGTH = 2000;
export const IMAGE_URL_MAX_LENGTH = 500;

/** Longest search term: as long as a listing title, so a whole title can be searched. */
export const SEARCH_TERM_MAX_LENGTH = TITLE_MAX_LENGTH;

const imageUrlSchema = z.url({ protocol: /^https?$/ });

function isEmptyOrImageUrl(value: string): boolean {
	return value === "" || imageUrlSchema.safeParse(value).success;
}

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
		image: z
			.string()
			.trim()
			.max(
				IMAGE_URL_MAX_LENGTH,
				`Die URL darf höchstens ${IMAGE_URL_MAX_LENGTH} Zeichen lang sein.`,
			)
			.refine(isEmptyOrImageUrl, "Bitte gib eine gültige URL ein."),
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
