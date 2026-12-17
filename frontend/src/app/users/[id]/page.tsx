import { formatDate, isExpired } from "@food-swap/shared/dates";
import { formatListingCount } from "@food-swap/shared/listing-count";
import { formatPlace } from "@food-swap/shared/places";
import { parseSort } from "@food-swap/shared/sorting";
import { cn } from "cn";
import { PencilIcon } from "lucide-react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import ListingActions from "@/components/listing/ListingAction";
import ListingCard from "@/components/listing/ListingCard";
import ListingsPagination from "@/components/listing/ListingsPagination";
import { SortingMenu } from "@/components/listing/SortingMenu";
import ViewMenu from "@/components/listing/ViewMenu";
import { Button } from "@/components/ui/button";
import { CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { FieldDescription } from "@/components/ui/field";
import { NotificationSetting } from "@/components/user/NotificationSetting";
import { ProfileEditCollapsible } from "@/components/user/ProfileEditCollapsible";
import { UserDelete } from "@/components/user/UserDelete";
import { UserLogoutEverywhere } from "@/components/user/UserLogoutEverywhere";
import { UserUpdate } from "@/components/user/UserUpdate";
import { getCategories } from "@/lib/categories.service";
import { EAGER_PHOTOS, LISTING_VIEW_CLASSES } from "@/lib/constants/listing.constants";
import { getT } from "@/lib/i18n.server";
import { getUserListings } from "@/lib/listings.service";
import { getTags } from "@/lib/tags.service";
import { getCurrentUser, getUserById } from "@/lib/users.service";
import { parsePage } from "@/utils/pagination";

export async function generateMetadata({ params }: PageProps<"/users/[id]">): Promise<Metadata> {
	const { id } = await params;
	const [user, currentUser] = await Promise.all([getUserById(id), getCurrentUser()]);

	if (!user) notFound();
	const { t } = await getT();

	return {
		title:
			currentUser?.id === id
				? t("nav.myProfile")
				: t("profile.ofUser", { name: user.name ?? user.username }),
	};
}

export default async function UserPage({ params, searchParams }: PageProps<"/users/[id]">) {
	const { id: userId } = await params;
	const query = await searchParams;

	const user = await getUserById(userId);
	if (!user) notFound();

	const currentUser = await getCurrentUser();
	const isOwner = currentUser?.id === userId;
	const { t } = await getT();

	const page = parsePage(query.page);
	const sort = parseSort(query.sort, false);

	const view = query.view === "list" ? "list" : "grid";
	const categories = await getCategories();
	const tags = await getTags();

	const listingsData = await getUserListings({ userId, page, sort });

	if (!listingsData) {
		notFound();
	}

	const { totalPages } = listingsData.meta;
	if (totalPages > 0 && page > totalPages) {
		redirect(`/users/${userId}?page=${totalPages}&sort=${sort}&view=${view}`);
	}

	return (
		<>
			{/* matches the listing cards below: (100% - gaps) / columns * span + spanned gaps */}
			<section
				aria-label={t("profile.title")}
				className={cn(
					"rounded-xl border bg-card p-4",
					view === "grid"
						? "max-w-2xl sm:w-[calc(50%-0.75rem)] lg:w-[calc((100%-3rem)/3)] xl:w-[calc(50%-0.75rem)]"
						: "lg:w-[calc(50%-0.75rem)]",
				)}
			>
				<ProfileEditCollapsible>
					<div className="flex items-start justify-between gap-3">
						<div className="min-w-0">
							<h1 className="text-2xl wrap-break-word">
								{user.name ?? user.username}
							</h1>
							{!user.name && (
								<FieldDescription>{t("profile.noName")}</FieldDescription>
							)}
						</div>
						{isOwner && (
							<CollapsibleTrigger asChild>
								<Button
									variant="outline"
									className="shrink-0"
									aria-label={t("profile.edit")}
								>
									<PencilIcon aria-hidden="true" />
									{/* same breakpoints as the edit button in the listing cards */}
									<span
										className={
											view === "list"
												? "sr-only sm:not-sr-only"
												: "sr-only md:not-sr-only"
										}
									>
										{t("common.edit")}
									</span>
								</Button>
							</CollapsibleTrigger>
						)}
					</div>

					<dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
						{isOwner && (
							<>
								<dt className="text-muted-foreground">{t("profile.username")}</dt>
								<dd className="text-foreground">{user.username}</dd>

								<dt className="text-muted-foreground">{t("profile.place")}</dt>
								<dd className="text-foreground">
									{currentUser.place
										? formatPlace(currentUser.place)
										: t("profile.noPlace")}
								</dd>
							</>
						)}

						<dt className="text-muted-foreground">{t("profile.registeredSince")}</dt>
						<dd className="text-foreground">{formatDate(user.createdAt)}</dd>
					</dl>

					{isOwner && (
						<CollapsibleContent className="mt-4 flex flex-col gap-4 border-t pt-4">
							<UserUpdate
								currentName={user.name ?? undefined}
								currentPlace={currentUser.place}
							/>
							<div className="border-t pt-4">
								<NotificationSetting />
							</div>
							<div className="flex items-center justify-between gap-4 border-t pt-4">
								<p className="text-sm text-muted-foreground">
									{t("profile.logoutEverywhere.hint")}
								</p>
								<UserLogoutEverywhere />
							</div>
							<div className="flex items-center justify-between gap-4 border-t pt-4">
								<p className="text-sm text-muted-foreground">
									{t("profile.delete.leave")}
								</p>
								<UserDelete />
							</div>
						</CollapsibleContent>
					)}
				</ProfileEditCollapsible>
			</section>

			<>
				<h2 className="mt-10 mb-3 text-h3">
					{isOwner
						? t("profile.listings.mine")
						: t("profile.listings.ofUser", { name: user.name ?? user.username })}
				</h2>
				{listingsData.data.length > 0 && (
					<div className="mb-3 flex flex-wrap items-center justify-between gap-3 sm:mb-6">
						<p>{formatListingCount(listingsData.meta.total)}</p>
						<div className="ml-auto flex items-center gap-2">
							<ViewMenu view={view} />
							<SortingMenu sort={sort} />
						</div>
					</div>
				)}

				{listingsData.data.length === 0 ? (
					<p className="py-12 text-center text-gray-500">
						{isOwner
							? t("profile.listings.emptyMine")
							: t("profile.listings.emptyOther")}
					</p>
				) : (
					<>
						<ul className={LISTING_VIEW_CLASSES[view]}>
							{listingsData.data.map((listing, index) => (
								<li key={listing.id}>
									<ListingCard
										listing={listing}
										variant={view}
										from="profile"
										eagerPhoto={index < EAGER_PHOTOS}
										showExpired={isOwner}
										showDeletionDate={isOwner}
										unavailable={
											isOwner &&
											(listing.status === "deactivated" ||
												isExpired(listing.endDate))
										}
										actions={
											isOwner && (
												<ListingActions
													listing={listing}
													categories={categories}
													tags={tags}
													isEditingInList
													layout={view}
												/>
											)
										}
									/>
								</li>
							))}
						</ul>
						<ListingsPagination
							page={listingsData.meta.page}
							totalPages={totalPages}
							searchParams={{ sort, view }}
						/>
					</>
				)}
			</>
		</>
	);
}
