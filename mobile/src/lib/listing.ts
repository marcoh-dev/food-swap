import { resolveImageUrl } from "@food-swap/shared/images";
import type { ListingImage, ListingResponse, ListingStatus } from "@food-swap/shared/types";
import type { SymbolViewProps } from "expo-symbols";

import { getEnv } from "@/env";

type ListingType = ListingResponse["type"];

/** Icons of the listing types: SF Symbols on iOS, Material Symbols on Android. */
export const LISTING_TYPE_ICONS: Record<ListingType, SymbolViewProps["name"]> = {
	swap: { ios: "repeat", android: "repeat" },
	giveaway: { ios: "gift", android: "redeem" },
};

/** The statuses shown as a badge on a listing; active listings get none. */
export const BADGE_STATUSES: ListingStatus[] = ["reserved", "deactivated"];

/** "1 Angebot", "16 Angebote" */
export function formatListingCount(count: number) {
	return `${count} ${count === 1 ? "Angebot" : "Angebote"}`;
}

/** "10 Ergebnisse für „Tomate“ in der Kategorie „Gemüse“ in „22301 Hamburg“";
 * the term, category and place only when searched for */
export function formatResultCount(count: number, term?: string, place?: string, category?: string) {
	let text = `${count} ${count === 1 ? "Ergebnis" : "Ergebnisse"}`;
	if (term) text += ` für „${term}“`;
	if (category) text += ` in der Kategorie „${category}“`;
	if (place) text += ` in „${place}“`;
	return text;
}

/** The full address of a listing image, also for photos uploaded to our backend. */
export function listingImageUrl(image: ListingImage): string {
	return resolveImageUrl(image.url, getEnv().EXPO_PUBLIC_API_URL);
}
