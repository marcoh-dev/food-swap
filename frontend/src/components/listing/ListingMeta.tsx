import {
	formatDate,
	getDaysUntil,
	getDeletionLabel,
	getEndDateLabel,
} from "@food-swap/shared/dates";
import { formatDistance, formatPlace } from "@food-swap/shared/places";
import type { ListingResponse } from "@food-swap/shared/types";
import { cn } from "cn";
import {
	CircleAlertIcon,
	GiftIcon,
	MapPinIcon,
	NavigationIcon,
	RepeatIcon,
	TimerIcon,
	UserIcon,
} from "lucide-react";
import Link from "next/link";

import { OwnFavoriteCount } from "@/components/listing/OwnFavoriteCount";
import { getT } from "@/lib/i18n.server";

import ListingDate from "./ListingDate";

export default async function ListingMeta({
	listing,
	dateVariant,
	showDeletionDate = false,
	compactType = false,
	hideType = false,
	hideEndDate = false,
	className,
	showOwner = false,
	favoriteCount,
}: {
	listing: Pick<
		ListingResponse,
		"id" | "place" | "type" | "createdAt" | "endDate" | "distance" | "owner" | "favoriteCount"
	>;
	dateVariant?: "relative" | "full";
	showDeletionDate?: boolean;
	compactType?: boolean;
	hideType?: boolean;
	hideEndDate?: boolean;
	className?: string;
	showOwner?: boolean;
	/** On own listings: how many users saved it, as the number or the whole sentence */
	favoriteCount?: "number" | "sentence";
}) {
	const { t } = await getT();
	const TypeIcon = listing.type === "swap" ? RepeatIcon : GiftIcon;
	const daysLeft = getDaysUntil(listing.endDate);
	const deletionLabel = showDeletionDate ? getDeletionLabel(listing.endDate) : null;

	return (
		<p className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 text-sm", className)}>
			<span className="inline-flex items-center gap-1">
				<MapPinIcon className="size-4" aria-hidden="true" />
				{formatPlace(listing.place)}
			</span>
			{showOwner && (
				<span className="inline-flex items-center gap-1">
					<UserIcon className="size-4" aria-hidden="true" />
					<Link href={`/users/${listing.owner.id}`}>
						<span className="sr-only">{t("listings.detail.offeredBy")} </span>
						{listing.owner.name ?? listing.owner.username}
					</Link>
				</span>
			)}
			{listing.distance !== undefined && (
				<span className="inline-flex items-center gap-1">
					<NavigationIcon className="size-4" aria-hidden="true" />
					{formatDistance(listing.distance)}
				</span>
			)}
			{!hideType && (
				<span className="inline-flex items-center gap-1">
					<TypeIcon className="size-4" aria-hidden="true" />
					<span className={cn(compactType && "sr-only sm:not-sr-only")}>
						{t(`listings.type.${listing.type}`)}
					</span>
				</span>
			)}

			{dateVariant && <ListingDate createdAt={listing.createdAt} variant={dateVariant} />}
			{!hideEndDate && (
				<span className="inline-flex items-center gap-1">
					<TimerIcon className="size-4" aria-hidden="true" />
					{dateVariant === "full"
						? t("listings.endDate.until", { date: formatDate(listing.endDate) })
						: getEndDateLabel(daysLeft, listing.endDate, dateVariant)}
				</span>
			)}
			{favoriteCount && (
				<OwnFavoriteCount
					listingId={listing.id}
					ownerId={listing.owner.id}
					count={listing.favoriteCount}
					sentence={favoriteCount === "sentence"}
				/>
			)}
			{deletionLabel && (
				<span className="inline-flex basis-full items-center gap-1">
					<CircleAlertIcon className="size-4 text-destructive" aria-hidden="true" />
					{deletionLabel}
				</span>
			)}
		</p>
	);
}
