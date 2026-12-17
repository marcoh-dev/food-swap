"use client";

import { resolveImageUrl } from "@food-swap/shared/images";
import type { ListingImage } from "@food-swap/shared/types";
import { cn } from "cn";
import Image from "next/image";
import { useT } from "next-i18next/client";
import { type ReactNode, useEffect, useState } from "react";

import ListingImagePlaceholder from "@/components/listing/ListingImagePlaceholder";
import {
	Carousel,
	type CarouselApi,
	CarouselContent,
	CarouselItem,
} from "@/components/ui/carousel";
import { env } from "@/env";

type Props = {
	images: ListingImage[];
	title: string;
	className?: string;
	/** Badges and notices on top of the photo. */
	children?: ReactNode;
};

/**
 * Keeps the first and last photo from being pulled past the edge; Embla has no option for it, so
 * this holds its engine at the edge (the way Embla's author suggests).
 */
function stopAtEdges(api: NonNullable<CarouselApi>) {
	const {
		limit,
		location,
		offsetLocation,
		previousLocation,
		target,
		translate,
		scrollBody,
		scrollTo,
	} = api.internalEngine();
	const position = location.get();
	const edge = position > limit.max ? limit.max : position < limit.min ? limit.min : null;

	if (edge === null) {
		translate.toggleActive(true);
		return;
	}
	offsetLocation.set(edge);
	location.set(edge);
	previousLocation.set(edge);
	target.set(edge);
	translate.to(edge);
	translate.toggleActive(false);
	scrollBody.useDuration(0).useFriction(0);
	scrollTo.distance(0, false);
}

/**
 * The detail page's photos: swipe or drag through them like in the app, or pick one of the
 * thumbnails below when there are several.
 */
export default function ListingGallery({ images, title, className, children }: Props) {
	const { t } = useT();
	const [api, setApi] = useState<CarouselApi>();
	const [selected, setSelected] = useState(0);
	// After editing, the listing may have fewer photos than before
	const index = selected < images.length ? selected : 0;
	const canSwipe = images.length > 1;

	// The thumbnails follow swiping and dragging
	useEffect(() => {
		if (!api) return;
		const onSelect = () => setSelected(api.selectedScrollSnap());
		api.on("select", onSelect);
		// After editing, Embla shows another photo when the selected one is gone
		api.on("reInit", onSelect);
		api.on("scroll", stopAtEdges);
		return () => {
			api.off("select", onSelect);
			api.off("reInit", onSelect);
			api.off("scroll", stopAtEdges);
		};
	}, [api]);

	function show(i: number) {
		const jump = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		api?.scrollTo(i, jump);
	}

	return (
		<>
			<div id="listing-image" className={className}>
				{images.length > 0 ? (
					<Carousel
						setApi={setApi}
						opts={{ watchDrag: canSwipe }}
						aria-label={t("listings.photos.label")}
						aria-roledescription={t("listings.photos.gallery")}
						// Focused, ← and → switch photos
						tabIndex={canSwipe ? 0 : undefined}
						// On a layer above the photos, which would cover the element's own outline
						className="absolute inset-0 outline-none after:pointer-events-none after:absolute after:inset-0 after:z-10 after:-outline-offset-2 after:outline-ring focus-visible:after:outline-2 focus-visible:after:outline-solid *:data-[slot=carousel-content]:h-full"
					>
						<CarouselContent className="ml-0 h-full">
							{images.map((image, i) => (
								<CarouselItem
									key={image.id}
									// The alt text already says "Foto 2 von 3"; screen readers only get the shown photo
									role={undefined}
									aria-roledescription={undefined}
									aria-hidden={i !== index}
									className={cn(
										"relative h-full pl-0",
										canSwipe && "cursor-grab active:cursor-grabbing",
									)}
								>
									<Image
										src={resolveImageUrl(
											image.url,
											env.NEXT_PUBLIC_FOODSWAP_API_URL,
										)}
										alt={
											canSwipe
												? t("listings.photos.photoOf", {
														index: i + 1,
														count: images.length,
														title,
													})
												: title
										}
										fill
										sizes="(min-width: 768px) 672px, 100vw"
										// The page's main photo: loads right away instead of lazily like the others
										preload={i === 0}
										fetchPriority={i === 0 ? "high" : undefined}
										className="object-cover"
									/>
								</CarouselItem>
							))}
						</CarouselContent>
					</Carousel>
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
							onClick={() => show(i)}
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
