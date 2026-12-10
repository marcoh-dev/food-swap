"use client";

import { resolveImageUrl } from "@food-swap/shared/images";
import type { ListingImage } from "@food-swap/shared/types";
import { cn } from "cn";
import Image from "next/image";
import { useT } from "next-i18next/client";
import { type ReactNode, useState } from "react";

import ListingImagePlaceholder from "@/components/listing/ListingImagePlaceholder";
import { env } from "@/env";

type Props = {
	images: ListingImage[];
	title: string;
	className?: string;
	/** Badges and notices on top of the photo. */
	children?: ReactNode;
};

/** The detail page's photos: one large, with thumbnails below to switch when there are several. */
export default function ListingGallery({ images, title, className, children }: Props) {
	const { t } = useT();
	const [selected, setSelected] = useState(0);
	// After editing, the listing may have fewer photos than before
	const index = selected < images.length ? selected : 0;
	const image = images[index];

	return (
		<>
			<div id="listing-image" className={className}>
				{image ? (
					<Image
						src={resolveImageUrl(image.url, env.NEXT_PUBLIC_FOODSWAP_API_URL)}
						alt={
							images.length > 1
								? t("listings.photos.photoOf", {
										index: index + 1,
										count: images.length,
										title,
									})
								: title
						}
						fill
						sizes="(min-width: 768px) 672px, 100vw"
						className="object-cover"
					/>
				) : (
					<ListingImagePlaceholder />
				)}
				{children}
			</div>
			{images.length > 1 && (
				<div className="flex gap-2 px-(--card-spacing)">
					{images.map((thumbnail, i) => (
						<button
							key={thumbnail.id}
							type="button"
							onClick={() => setSelected(i)}
							aria-label={t("listings.photos.show", {
								index: i + 1,
								count: images.length,
							})}
							aria-current={i === index ? "true" : undefined}
							className={cn(
								"relative size-16 overflow-hidden rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring",
								i === index
									? "ring-2 ring-primary"
									: "opacity-60 hover:opacity-100",
							)}
						>
							<Image
								src={resolveImageUrl(
									thumbnail.url,
									env.NEXT_PUBLIC_FOODSWAP_API_URL,
								)}
								alt=""
								fill
								sizes="64px"
								className="object-cover"
							/>
						</button>
					))}
				</div>
			)}
		</>
	);
}
