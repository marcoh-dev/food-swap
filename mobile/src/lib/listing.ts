import { resolveImageUrl } from "@food-swap/shared/images";
import type { ListingImage } from "@food-swap/shared/types";

import { getEnv } from "@/env";

/** The full address of a listing image, also for photos uploaded to our backend. */
export function listingImageUrl(image: ListingImage): string {
	return resolveImageUrl(image.url, getEnv().EXPO_PUBLIC_API_URL);
}
