"use client";

import outlineImage from "@food-swap/shared/assets/favorite-outline.svg";
import type { StaticImageData } from "next/image";
import { useT } from "next-i18next/client";

import { useFavoriteCount } from "@/hooks/useFavoriteCount";
import { useChatStore } from "@/store/chat.store";

// Next.js types SVG imports as any; the default loader returns StaticImageData.
const OUTLINE = (outlineImage as StaticImageData).src;

type Props = {
	listingId: string;
	ownerId: string;
	/** How many users saved the listing when the page was loaded */
	count: number;
	/** For the detail page: the whole sentence instead of only the number */
	sentence?: boolean;
};

/**
 * How many users saved one of the user's own listings, live, next to the place and date. Own
 * listings can't be saved, so there's no tomato button on their photo that looks clickable.
 * Nothing on other people's listings and at 0.
 */
export function OwnFavoriteCount({
	listingId,
	ownerId,
	count: loadedCount,
	sentence = false,
}: Props) {
	const { t } = useT();
	const userId = useChatStore((state) => state.userId);
	const count = useFavoriteCount(listingId, loadedCount);

	if (userId !== ownerId || count === 0) return null;

	const label = t("listings.favorite.count", { count });
	return (
		<span className="inline-flex items-center gap-1">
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
