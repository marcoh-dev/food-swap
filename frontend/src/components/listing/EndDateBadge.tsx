import { getDaysUntil, getEndDateLabel } from "@food-swap/shared/dates";
import { endDateRules } from "@food-swap/shared/endDate";
import type { ListingResponse } from "@food-swap/shared/types";
import { TimerIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";

/** "Noch 2 Tage", "Läuft heute ab" or "Abgelaufen" on a listing's photo; nothing before the last week. */
export default function EndDateBadge({ listing }: { listing: Pick<ListingResponse, "endDate"> }) {
	const daysLeft = getDaysUntil(listing.endDate);

	if (daysLeft > endDateRules.soonDays) return null;

	return (
		<Badge className="bg-card text-muted-foreground shadow-sm">
			{daysLeft >= 0 && <TimerIcon aria-hidden="true" />}
			{getEndDateLabel(daysLeft, listing.endDate)}
		</Badge>
	);
}
