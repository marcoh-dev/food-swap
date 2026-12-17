import { badgeStatuses } from "@food-swap/shared/listing-status";
import type { ListingResponse } from "@food-swap/shared/types";

import { Badge } from "@/components/ui/badge";
import { getT } from "@/lib/i18n.server";

/** "Reserviert" or "Deaktiviert" on a listing card's photo; the detail page has a sentence instead. */
export default async function StatusBadge({
	listing,
}: {
	listing: Pick<ListingResponse, "status">;
}) {
	if (!badgeStatuses.includes(listing.status)) return null;

	const { t } = await getT();
	return (
		<Badge className="bg-background text-foreground shadow-sm">
			{t(`listings.status.${listing.status}`)}
		</Badge>
	);
}
