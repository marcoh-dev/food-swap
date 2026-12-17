import { isExpired } from "@food-swap/shared/dates";
import { FAVORITES_SORT_LABELS, parseSort } from "@food-swap/shared/sorting";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { FavoriteListItem } from "@/components/listing/FavoriteListItem";
import { FavoritesCount } from "@/components/listing/FavoritesCount";
import ListingCard from "@/components/listing/ListingCard";
import ListingsPagination from "@/components/listing/ListingsPagination";
import { SortingMenu } from "@/components/listing/SortingMenu";
import ViewMenu from "@/components/listing/ViewMenu";
import { EAGER_PHOTOS, LISTING_VIEW_CLASSES } from "@/lib/constants/listing.constants";
import { getFavorites } from "@/lib/favorites.service";
import { getT } from "@/lib/i18n.server";
import { getCurrentUser } from "@/lib/users.service";
import { parsePage } from "@/utils/pagination";

export async function generateMetadata(): Promise<Metadata> {
	const { t } = await getT();
	return { title: t("nav.tabs.favorites") };
}

export default async function FavoritesPage({ searchParams }: PageProps<"/favorites">) {
	const currentUser = await getCurrentUser();
	if (!currentUser) redirect("/login?redirect=/favorites");

	const query = await searchParams;
	const page = parsePage(query.page);
	const sort = parseSort(query.sort, false);
	const view = query.view === "list" ? "list" : "grid";
	const { t } = await getT();

	const favorites = await getFavorites({ page, sort });
	const { totalPages } = favorites.meta;
	if (totalPages > 0 && page > totalPages) {
		redirect(`/favorites?page=${totalPages}&sort=${sort}&view=${view}`);
	}

	return (
		<>
			<h1 className="mb-3 text-h3">{t("nav.tabs.favorites")}</h1>
			{favorites.data.length > 0 && (
				<div className="mb-3 flex flex-wrap items-center justify-between gap-3 sm:mb-6">
					<FavoritesCount
						total={favorites.meta.total}
						listingIds={favorites.data.map(({ id }) => id)}
					/>
					<div className="ml-auto flex items-center gap-2">
						<ViewMenu view={view} />
						<SortingMenu sort={sort} labels={FAVORITES_SORT_LABELS} />
					</div>
				</div>
			)}

			{favorites.data.length === 0 ? (
				<p className="py-12 text-center">{t("listings.favorite.empty")}</p>
			) : (
				<>
					<ul className={LISTING_VIEW_CLASSES[view]}>
						{favorites.data.map((listing, index) => (
							<FavoriteListItem key={listing.id} listingId={listing.id}>
								<ListingCard
									listing={listing}
									variant={view}
									from="favorites"
									eagerPhoto={index < EAGER_PHOTOS}
									showExpired
									unavailable={
										listing.status === "deactivated" ||
										isExpired(listing.endDate)
									}
								/>
							</FavoriteListItem>
						))}
					</ul>
					<ListingsPagination
						page={favorites.meta.page}
						totalPages={totalPages}
						searchParams={{ sort, view }}
					/>
				</>
			)}
		</>
	);
}
