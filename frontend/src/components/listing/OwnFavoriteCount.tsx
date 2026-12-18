"use client";

import outlineImage from "@food-swap/shared/assets/favorite-outline.svg";
import { cn } from "cn";
import type { StaticImageData } from "next/image";
import { useT } from "next-i18next/client";
import { useState } from "react";

import { useFavoriteCount } from "@/hooks/useFavoriteCount";

// Next.js types SVG imports as any; the default loader returns StaticImageData.
const OUTLINE = (outlineImage as StaticImageData).src;

type Props = {
	listingId: string;
	/** How many users saved the listing when the page was loaded */
	count: number;
	/** For the detail page: the whole sentence instead of only the number */
	sentence?: boolean;
};

/**
 * How many users saved one of the user's own listings, live, next to the place and date. Own
 * listings can't be saved, so there's no tomato button on their photo that looks clickable.
 * Nothing at 0. When someone saves it while it's shown, it briefly
 * turns red, like in the app.
 */
export function OwnFavoriteCount({ listingId, count: loadedCount, sentence = false }: Props) {
	const { t } = useT();
	const count = useFavoriteCount(listingId, loadedCount);
	// Counts the rises while shown; each one remounts the item below, which restarts the flash
	const [shown, setShown] = useState({ count, flashes: 0 });
	if (shown.count !== count) {
		setShown({ count, flashes: shown.flashes + Number(count > shown.count) });
	}

	if (count === 0) return null;

	const label = t("listings.favorite.count", { count });
	return (
		<span
			key={shown.flashes}
			className={cn(
				"inline-flex items-center gap-1",
				shown.flashes > 0 && "animate-[favorite-flash_1.5s_ease-in-out]",
			)}
		>
			<span
				aria-hidden="true"
				className="size-4 bg-current [mask-size:contain] [mask-position:center] [mask-repeat:no-repeat] forced-colors:bg-[color:CanvasText]"
				style={{ maskImage: `url(${OUTLINE})` }}
			/>
			{sentence ? (
				label
			) : (
				<>
					<span aria-hidden="true">{count}</span>
					<span className="sr-only">{label}</span>
				</>
			)}
		</span>
	);
}
