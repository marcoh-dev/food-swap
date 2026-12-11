import { isExpired } from "@food-swap/shared/dates";
import type { ListingResponse } from "@food-swap/shared/types";

import { Badge } from "@/components/ui/badge";
import { getT } from "@/lib/i18n.server";

export default async function ExpiredBadge({
	listing,
}: {
	listing: Pick<ListingResponse, "endDate">;
}) {
	if (!isExpired(listing.endDate)) return null;

	const { t } = await getT();
	return <Badge variant="expired">{t("listings.endDate.expired")}</Badge>;
}
