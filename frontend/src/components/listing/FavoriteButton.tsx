"use client";

import filledImage from "@food-swap/shared/assets/favorite-filled.svg";
import outlineImage from "@food-swap/shared/assets/favorite-outline.svg";
import { cn } from "cn";
import type { StaticImageData } from "next/image";
import { useT } from "next-i18next/client";
import { type CSSProperties, useState } from "react";

import { useFavoriteIds, useToggleFavorite } from "@/lib/favoriteQueries";
import { useChatStore } from "@/store/chat.store";

// Next.js types SVG imports as any; the default loader returns StaticImageData.
const FILLED = (filledImage as StaticImageData).src;
const OUTLINE = (outlineImage as StaticImageData).src;

// As variables, so the classes can switch the shape on hover
const MASKS = { "--filled": `url(${FILLED})`, "--outline": `url(${OUTLINE})` } as CSSProperties;

type Props = {
	listingId: string;
	ownerId: string;
	/** Loads the page again after removing, e.g. to fill up the Favoriten page */
	refreshOnRemove?: boolean;
	/** The circle's size and position, e.g. `size-7` */
	className?: string;
};

/**
 * Adds the listing to the Favoriten or removes it; hidden while logged out, on own listings and
 * until the saved IDs are loaded. Its circle looks like the "Endet bald" pill; once saved, the
 * tomato is filled: red in light mode, cream on a red circle in dark mode, like in the app. On
 * hover, it shows the other shape in the saved colour; right after a click it shows the new state
 * until the pointer leaves.
 */
export function FavoriteButton({ listingId, ownerId, refreshOnRemove, className }: Props) {
	const { t } = useT();
	const userId = useChatStore((state) => state.userId);
	const favoriteIds = useFavoriteIds();
	const { mutate } = useToggleFavorite({ refreshOnRemove });
	const [justClicked, setJustClicked] = useState(false);

	if (!favoriteIds || userId === ownerId) return null;

	const isFavorite = favoriteIds.has(listingId);

	return (
		<button
			type="button"
			aria-label={t("listings.favorite.label")}
			aria-pressed={isFavorite}
			onClick={() => {
				mutate({ listingId, isFavorite });
				setJustClicked(true);
			}}
			onPointerLeave={() => setJustClicked(false)}
			className={cn(
				"group flex items-center justify-center rounded-full bg-background shadow-sm outline-none focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring focus-visible:outline-solid",
				isFavorite && "dark:bg-primary",
				// High contrast: the user's own colours, so the tomato never blends into the circle
				"forced-colors:border forced-colors:border-[color:CanvasText] forced-colors:bg-[color:Canvas]! forced-colors:forced-color-adjust-none",
				className,
			)}
		>
			<span
				aria-hidden="true"
				className={cn(
					"size-[72%] [mask-size:contain] [mask-position:center] [mask-repeat:no-repeat]",
					isFavorite
						? "bg-primary [mask-image:var(--filled)] dark:bg-foreground"
						: "bg-foreground [mask-image:var(--outline)]",
					!justClicked &&
						(isFavorite
							? "group-hover:[mask-image:var(--outline)]"
							: "group-hover:bg-primary group-hover:[mask-image:var(--filled)] dark:group-hover:bg-foreground"),
					"forced-colors:bg-[color:CanvasText]!",
				)}
				style={MASKS}
			/>
		</button>
	);
}
