import { isExpired } from "@food-swap/shared/dates";
import { parseRadius } from "@food-swap/shared/radius";
import type { ListingChatStatus } from "@food-swap/shared/types";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ListingChat } from "@/components/chat/ListingChat";
import ListingActions from "@/components/listing/ListingAction";
import ListingCard from "@/components/listing/ListingCard";
import SearchBar from "@/components/search/SearchBar";
import BackButton from "@/components/shared/BackButton";
import { Button } from "@/components/ui/button";
import { getCategories } from "@/lib/categories.service";
import { getListingChatStatus } from "@/lib/chats.service";
import { getT } from "@/lib/i18n.server";
import { getListingById } from "@/lib/listings.service";
import { getPlaceBySlug } from "@/lib/places.service";
import { getTags } from "@/lib/tags.service";
import { getCurrentUser } from "@/lib/users.service";

export async function generateMetadata({ params }: PageProps<"/listings/[id]">): Promise<Metadata> {
	const { id } = await params;
	const listing = await getListingById(id);
	const { t } = await getT();

	return {
		title: listing ? listing.title : t("listings.notFound.title"),
	};
}

export default async function ListingDetailPage({
	params,
	searchParams,
}: PageProps<"/listings/[id]">) {
	const { id } = await params;
	const { term, place, radius, edit, from } = await searchParams;
	const selectedPlace = typeof place === "string" ? await getPlaceBySlug(place) : null;
	const listing = await getListingById(id);
	const categories = await getCategories();
	const tags = await getTags();
	const currentUser = await getCurrentUser();
	const { t } = await getT();

	if (!listing) notFound();

	const isOwner = currentUser?.id === listing.owner.id;
	const isFromProfile = from === "profile";
	const ownerName = listing.owner.name ?? listing.owner.username;
	const chatStatus: ListingChatStatus | null =
		currentUser && !isOwner
			? await getListingChatStatus(listing.id).catch(() => ({
					chatId: null,
					hidden: false,
				}))
			: null;

	return (
		<>
			<div className="mb-8">
				<SearchBar
					defaultTerm={typeof term === "string" ? term : undefined}
					defaultPlace={selectedPlace}
					defaultRadius={
						selectedPlace && typeof radius === "string"
							? parseRadius(radius)
							: undefined
					}
				/>
			</div>
			<BackButton
				href={isFromProfile ? `/users/${listing.owner.id}` : "/listings"}
				label={
					isFromProfile
						? t("listings.detail.backToProfile")
						: t("listings.detail.backToListings")
				}
				preferHistory={from === "listings" || isFromProfile}
			/>
			<ListingCard
				listing={listing}
				variant="detail"
				showExpired
				showDeletionDate={isOwner}
				showEndDate={isOwner}
				unavailable={listing.status === "deactivated" || isExpired(listing.endDate)}
				className="mt-2 h-auto w-full max-w-2xl"
				actions={
					<>
						{isOwner && (
							<ListingActions
								listing={listing}
								categories={categories}
								tags={tags}
								initialEditing={edit === "true"}
							/>
						)}
						{chatStatus && (
							<ListingChat
								listingId={listing.id}
								ownerId={listing.owner.id}
								ownerName={ownerName}
								status={chatStatus}
							/>
						)}
						{!currentUser && (
							<div className="flex flex-col items-start gap-3">
								<p className="text-sm">
									{t("listings.detail.loginToWrite", { name: ownerName })}
								</p>
								<Button variant="outline" asChild>
									<Link href={`/login?redirect=/listings/${listing.id}`}>
										{t("auth.login.submit")}
									</Link>
								</Button>
							</div>
						)}
					</>
				}
			>
				<p className="mt-3 text-xs text-muted-foreground">
					Angeboten von <Link href={`/users/${listing.owner.id}`}>{ownerName}</Link>
				</p>
			</ListingCard>
		</>
	);
}
