import { isExpired } from "@food-swap/shared/dates";
import { resolveImageUrl } from "@food-swap/shared/images";
import type { ListingResponse } from "@food-swap/shared/types";
import { cn } from "cn";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import CategoryBadge from "@/components/listing/CategoryBadge";
import EndDateBadge from "@/components/listing/EndDateBadge";
import { FavoriteButton } from "@/components/listing/FavoriteButton";
import ListingGallery from "@/components/listing/ListingGallery";
import ListingImagePlaceholder from "@/components/listing/ListingImagePlaceholder";
import ListingMeta from "@/components/listing/ListingMeta";
import StatusBadge from "@/components/listing/StatusBadge";
import TagList from "@/components/listing/TagList";
import TypeBadge from "@/components/listing/TypeBadge";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { env } from "@/env";
import { getT } from "@/lib/i18n.server";
import type { ListingOrigin } from "@/lib/types/listing.types";
import { getCurrentUser } from "@/lib/users.service";

const GRID_IMAGE_SIZE = "aspect-square w-full sm:aspect-[4/3] lg:aspect-video";

type ListingCardProps = {
	listing: ListingResponse;
	variant?: "grid" | "list" | "detail";
	from?: ListingOrigin;
	showDeletionDate?: boolean;
	showEndDate?: boolean;
	/** Loads the photo right away instead of lazily, for the cards visible at the top of a page */
	eagerPhoto?: boolean;
	actions?: ReactNode;
	children?: ReactNode;
	className?: string;
};

export default async function ListingCard({
	listing,
	variant = "grid",
	from,
	showDeletionDate = false,
	showEndDate = false,
	eagerPhoto = false,
	actions,
	children,
	className,
}: ListingCardProps) {
	const { t } = await getT();
	const currentUser = await getCurrentUser();
	// Own listings show how many users saved them as text, since they can't be saved themselves
	const isOwner = currentUser?.id === listing.owner.id;
	const isList = variant === "list";
	const isDetail = variant === "detail";
	// Only in "Meine Angebote", the Favoriten and on the detail page: the other lists leave them out
	const unavailable = listing.status === "deactivated" || isExpired(listing.endDate);
	const isReserved = listing.status === "reserved";
	const Heading = isDetail ? "h1" : "h2";
	const titleId = `listing-${listing.id}-title`;
	const bodyClassName = cn(
		"relative no-underline",
		isList
			? "col-span-2 col-start-1 row-span-2 row-start-1 grid grid-cols-subgrid grid-rows-subgrid"
			: "flex flex-1 flex-col gap-(--card-spacing)",
	);
	const imageClassName = cn(
		"@container relative overflow-hidden",
		isList
			? // padding spacer instead of aspect-square, so the image stretches with taller content
				"row-span-2 before:block before:pt-[100%] md:before:pt-[80%]"
			: GRID_IMAGE_SIZE,
	);
	const overlays = (
		<>
			{(unavailable || isReserved) && (
				<div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-overlay-muted p-4">
					{isDetail ? (
						<span className="text-center text-base font-semibold text-overlay-foreground [text-shadow:0_1px_6px_#000000,0_0_2px_#000000cc]">
							{unavailable ? t("listings.unavailable") : t("listings.reserved")}
						</span>
					) : (
						<>
							<StatusBadge listing={listing} />
							{unavailable && (
								<span className="sr-only">{t("listings.unavailable")}</span>
							)}
						</>
					)}
				</div>
			)}
			{/* After the dark layer, so they're drawn above it */}
			<div className="pointer-events-none absolute top-2 left-2 z-20">
				<EndDateBadge listing={listing} />
			</div>
			<div className="pointer-events-none absolute bottom-2 left-2 z-20 flex">
				<TypeBadge listing={listing} large={isDetail} />
			</div>
			{isDetail && !isOwner && (
				<FavoriteButton
					listingId={listing.id}
					isLoggedIn={!!currentUser}
					count={listing.favoriteCount}
					large
					className="absolute right-2 bottom-2 z-30"
				/>
			)}
		</>
	);
	const body = (
		<>
			{isDetail ? (
				<ListingGallery
					images={listing.images}
					title={listing.title}
					className={imageClassName}
				>
					{overlays}
				</ListingGallery>
			) : (
				<div className={imageClassName}>
					{listing.images[0] ? (
						<Image
							src={resolveImageUrl(
								listing.images[0].url,
								env.NEXT_PUBLIC_FOODSWAP_API_URL,
							)}
							alt=""
							fill
							loading={eagerPhoto ? "eager" : "lazy"}
							sizes={
								isList
									? "(min-width: 1024px) 250px, 40vw"
									: "(min-width: 1280px) 300px, (min-width: 1024px) 33vw, 50vw"
							}
							className="object-cover"
						/>
					) : (
						<ListingImagePlaceholder />
					)}
					{overlays}
				</div>
			)}
			<div className={cn("flex flex-col gap-3", isList && "min-w-0 flex-1 py-3")}>
				<CardHeader>
					<CardTitle
						className={cn(
							"wrap-break-word",
							isDetail ? "text-xl sm:text-h2" : "text-base sm:text-body",
						)}
						title={listing.title}
					>
						<Heading id={titleId} className={cn(!isDetail && "line-clamp-2")}>
							{listing.title}
						</Heading>
					</CardTitle>
					<CardDescription>
						<ListingMeta
							listing={listing}
							dateVariant={isDetail ? "full" : "relative"}
							showDeletionDate={showDeletionDate}
							hideType
							hideEndDate={!showEndDate}
							className="gap-y-1.5 text-xs"
							showOwner={isDetail}
							favoriteCount={isOwner ? (isDetail ? "sentence" : "number") : undefined}
						/>
					</CardDescription>
					<div className="mt-2 flex min-w-0 flex-col items-start gap-3">
						<CategoryBadge category={listing.category} />
						{isDetail ? (
							<TagList tags={listing.tags} />
						) : (
							<TagList
								tags={listing.tags}
								max={
									isList
										? { sm: 6, md: 8, lg: 5, xl: 6 }
										: { sm: 5, md: 6, lg: 5 }
								}
								scrollable
							/>
						)}
					</div>
				</CardHeader>
				<CardContent className={cn(!isDetail && "hidden sm:block")}>
					<p
						className={cn(
							"leading-normal font-light wrap-break-word",
							isDetail ? "text-sm whitespace-pre-line" : "line-clamp-2 text-[13px]",
						)}
					>
						{listing.description}
					</p>
					{children}
				</CardContent>
			</div>
		</>
	);

	return (
		<Card
			className={cn(
				"relative h-full overflow-hidden has-[>a:focus-visible]:ring-2 has-[>a:focus-visible]:ring-ring",
				isList
					? "grid grid-cols-[2fr_3fr] grid-rows-[1fr_auto] gap-0 py-0 max-sm:rounded-none"
					: "pt-0",
				className,
			)}
		>
			{isDetail ? (
				<div className={bodyClassName}>{body}</div>
			) : (
				<Link
					href={from ? `/listings/${listing.id}?from=${from}` : `/listings/${listing.id}`}
					aria-labelledby={titleId}
					className={cn(bodyClassName, "focus-visible:outline-none")}
				>
					{body}
				</Link>
			)}
			{/* Outside the link, so a click saves instead of opening the listing; covers the photo */}
			{!isDetail && !isOwner && (
				<div
					className={cn(
						"pointer-events-none z-30",
						isList
							? "relative col-start-1 row-span-2 row-start-1"
							: cn("absolute inset-x-0 top-0", GRID_IMAGE_SIZE),
					)}
				>
					<FavoriteButton
						listingId={listing.id}
						isLoggedIn={!!currentUser}
						count={listing.favoriteCount}
						className="absolute right-2 bottom-2"
					/>
				</div>
			)}
			{actions && (
				<CardFooter
					className={cn(
						"relative z-20 flex-col items-stretch",
						isList && "col-start-2 row-start-2",
					)}
				>
					{actions}
				</CardFooter>
			)}
		</Card>
	);
}
