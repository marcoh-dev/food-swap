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
	/** How many users saved the listing */
	count: number;
	/** For the detail page's larger photo */
	large?: boolean;
	/** The pill's position */
	className?: string;
};

/**
 * How many users saved the listing, and a button to add it to the Favoriten or remove it. While
 * logged out, on own listings and until the saved IDs are loaded, it's only the number, or nothing
 * if it's 0. Once saved, the tomato is filled: red in light mode, cream on a red pill in dark mode,
 * like in the app. On hover, it shows the other shape in the saved colour; right after a click it
 * shows the new state until the pointer leaves.
 */
export function FavoriteButton({
	listingId,
	ownerId,
	count: loadedCount,
	large = false,
	className,
}: Props) {
	const { t } = useT();
	const userId = useChatStore((state) => state.userId);
	const favoriteIds = useFavoriteIds();
	const { mutate } = useToggleFavorite();
	const [justClicked, setJustClicked] = useState(false);

	const canSave = favoriteIds !== undefined && userId !== ownerId;
	const isFavorite = canSave && favoriteIds.has(listingId);

	// What the loaded number already counts, to add or subtract the user's own click until the page
	// has loaded again with the new number
	const [counted, setCounted] = useState<{ count: number; isFavorite: boolean }>();
	if (canSave && counted?.count !== loadedCount) {
		setCounted({ count: loadedCount, isFavorite });
	}
	const ownChange = canSave && counted ? Number(isFavorite) - Number(counted.isFavorite) : 0;
	const count = Math.max(0, loadedCount + ownChange);
	const countLabel = count > 0 ? t("listings.favorite.count", { count }) : undefined;

	const pillClassName = cn(
		"flex items-center justify-center rounded-full bg-background shadow-sm",
		large ? "h-9 gap-1.5" : "h-7 gap-1",
		count > 0 ? (large ? "pr-2 pl-3" : "pr-1 pl-2") : large ? "w-12" : "w-10",
		// High contrast: the user's own colours, so the tomato never blends into the pill
		"forced-colors:border forced-colors:border-[color:CanvasText] forced-colors:bg-[color:Canvas]! forced-colors:forced-color-adjust-none",
		className,
	);
	const content = (
		<>
			{count > 0 && (
				<span
					aria-hidden="true"
					className={cn(
						"font-medium text-foreground forced-colors:text-[color:CanvasText]",
						large ? "text-sm" : "text-xs",
					)}
				>
					{count}
				</span>
			)}
			<span
				aria-hidden="true"
				className={cn(
					"[mask-size:contain] [mask-position:center] [mask-repeat:no-repeat]",
					large ? "size-6.5" : "size-5",
					isFavorite
						? "bg-primary [mask-image:var(--filled)] dark:bg-foreground"
						: "bg-foreground [mask-image:var(--outline)]",
					canSave &&
						!justClicked &&
						(isFavorite
							? "group-hover:[mask-image:var(--outline)]"
							: "group-hover:bg-primary group-hover:[mask-image:var(--filled)] dark:group-hover:bg-foreground"),
					"forced-colors:bg-[color:CanvasText]!",
				)}
				style={MASKS}
			/>
		</>
	);

	if (!canSave) {
		if (count === 0) return null;
		return (
			// Clicks and drags go to the card or photo below
			<div className={cn("pointer-events-none", pillClassName)}>
				<span className="sr-only">{countLabel}</span>
				{content}
			</div>
		);
	}

	return (
		<button
			type="button"
			aria-label={[t("listings.favorite.label"), countLabel].filter(Boolean).join(". ")}
			aria-pressed={isFavorite}
			onClick={() => {
				mutate({ listingId, isFavorite });
				setJustClicked(true);
			}}
			onPointerLeave={() => setJustClicked(false)}
			className={cn(
				"group pointer-events-auto outline-none focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring focus-visible:outline-solid",
				pillClassName,
				isFavorite && "dark:bg-primary",
			)}
		>
			{content}
		</button>
	);
}
