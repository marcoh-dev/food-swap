import { resolveImageUrl } from "@food-swap/shared/images";
import type { ListingImage, ListingResponse } from "@food-swap/shared/types";
import type { SymbolViewProps } from "expo-symbols";

import { getEnv } from "@/env";

type ListingType = ListingResponse["type"];

/** Icons of the listing types: SF Symbols on iOS, Material Symbols on Android. */
export const LISTING_TYPE_ICONS: Record<ListingType, SymbolViewProps["name"]> = {
	swap: { ios: "repeat", android: "repeat" },
	giveaway: { ios: "gift", android: "redeem" },
};

/** The full address of a listing image, also for photos uploaded to our backend. */
export function listingImageUrl(image: ListingImage): string {
	return resolveImageUrl(image.url, getEnv().EXPO_PUBLIC_API_URL);
}
