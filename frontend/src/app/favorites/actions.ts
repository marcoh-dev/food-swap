"use server";

import { t } from "@food-swap/shared/i18n";

import { addFavorite, getFavoriteIds, removeFavorite } from "@/lib/favorites.service";
import type { ActionResult } from "@/lib/types/common.types";

export async function getFavoriteIdsAction(): Promise<ActionResult<string[]>> {
	try {
		return { data: await getFavoriteIds() };
	} catch {
		return { error: t("listings.favorite.loadError") };
	}
}

export async function addFavoriteAction(listingId: string): Promise<ActionResult<null>> {
	try {
		await addFavorite(listingId);
		return { data: null };
	} catch {
		return { error: t("toasts.favoriteAddError") };
	}
}

export async function removeFavoriteAction(listingId: string): Promise<ActionResult<null>> {
	try {
		await removeFavorite(listingId);
		return { data: null };
	} catch {
		return { error: t("toasts.favoriteRemoveError") };
	}
}
