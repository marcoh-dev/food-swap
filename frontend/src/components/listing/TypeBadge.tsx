import type { ListingResponse } from "@food-swap/shared/types";
import { GiftIcon, RepeatIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { getT } from "@/lib/i18n.server";

export default async function TypeBadge({ listing }: { listing: Pick<ListingResponse, "type"> }) {
	const { t } = await getT();
	const TypeIcon = listing.type === "swap" ? RepeatIcon : GiftIcon;

	return (
		<Badge className="shrink-0 bg-background/90 text-foreground shadow-sm backdrop-blur-sm">
			<TypeIcon aria-hidden="true" />
			{/* Label only when the image (nearest @container) is wide enough */}
			<span className="sr-only @3xs:not-sr-only">{t(`listings.type.${listing.type}`)}</span>
		</Badge>
	);
}
