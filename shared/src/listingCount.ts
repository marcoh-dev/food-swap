import { t } from "./i18n.ts";
import { radiusLabel } from "./radius.ts";

/** "1 Angebot", "16 Angebote" */
export function formatListingCount(count: number): string {
	return t("listings.count", { count });
}

type ResultCountInput = {
	count: number;
	term?: string;
	category?: string;
	/** The searched place as text, e.g. "22301 Hamburg". */
	place?: string;
	radius?: number;
};

/**
 * "10 Angebote für „Tomate“ in der Kategorie „Gemüse“ in „22301 Hamburg“ (+5 km)"; each part
 * only when it was searched for.
 */
export function formatResultCount({ count, term, category, place, radius }: ResultCountInput) {
	return [
		formatListingCount(count),
		term && t("listings.results.term", { term }),
		category && t("listings.results.category", { category }),
		place && t("listings.results.place", { place }),
		place && radius && `(${radiusLabel(radius)})`,
	]
		.filter(Boolean)
		.join(" ");
}
