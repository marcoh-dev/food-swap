import type { ListingResponse } from "@food-swap/shared/types";
import { cn } from "cn";
import { GiftIcon, RepeatIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { getT } from "@/lib/i18n.server";

type Props = {
	listing: Pick<ListingResponse, "type">;
	/** For the detail page's larger photo */
	large?: boolean;
};

/** "Tauschen" or "Verschenken" on a listing's photo, as high as the Favoriten button next to it. */
export default async function TypeBadge({ listing, large = false }: Props) {
	const { t } = await getT();
	const TypeIcon = listing.type === "swap" ? RepeatIcon : GiftIcon;

	return (
		<Badge
			className={cn(
				"gap-1.5 bg-background text-foreground shadow-sm",
				large
					? "h-9 px-3 text-sm [&>svg]:size-4.5!"
					: "h-7 min-w-10 px-2.5 [&>svg]:size-4!",
			)}
		>
			<TypeIcon aria-hidden="true" />
			{/* Label only when the image (nearest @container) is wide enough */}
			<span className="sr-only @3xs:not-sr-only">{t(`listings.type.${listing.type}`)}</span>
		</Badge>
	);
}
