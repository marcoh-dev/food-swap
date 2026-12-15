import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { FAVORITE_IDS_QUERY_KEY } from "@/api/favorites";
import { ListingsList } from "@/components/listings/ListingsList";
import { RequireLogin } from "@/components/RequireLogin";
import { Text } from "@/components/ui/text";

export default function Favorites() {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	return (
		<RequireLogin>
			<ListingsList
				favorites
				emptyText={t("listings.favorite.empty")}
				header={<Text variant="h1">{t("nav.tabs.favorites")}</Text>}
				// The list only shows listings among the saved IDs, so those reload too (e.g. saved on the web)
				onRefresh={() =>
					queryClient.invalidateQueries({ queryKey: FAVORITE_IDS_QUERY_KEY })
				}
			/>
		</RequireLogin>
	);
}
