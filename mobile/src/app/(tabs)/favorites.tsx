import { useTranslation } from "react-i18next";

import { ListingsList } from "@/components/listings/ListingsList";
import { RequireLogin } from "@/components/RequireLogin";
import { Text } from "@/components/ui/text";

export default function Favorites() {
	const { t } = useTranslation();
	return (
		<RequireLogin>
			<ListingsList
				favorites
				emptyText={t("listings.favorite.empty")}
				header={<Text variant="h1">{t("nav.tabs.favorites")}</Text>}
			/>
		</RequireLogin>
	);
}
