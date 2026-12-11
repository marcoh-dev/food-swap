import { badgeStatuses } from "@food-swap/shared/listing-status";
import type { ListingResponse } from "@food-swap/shared/types";

import { Badge } from "@/components/ui/badge";
import { getT } from "@/lib/i18n.server";

export default async function StatusBadge({
	listing,
}: {
	listing: Pick<ListingResponse, "status" | "endDate">;
}) {
	if (!badgeStatuses.includes(listing.status)) return null;

	const { t } = await getT();
	return <Badge variant="status">{t(`listings.status.${listing.status}`)}</Badge>;
}
