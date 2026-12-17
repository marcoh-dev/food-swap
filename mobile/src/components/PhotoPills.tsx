import { ENDING_SOON_DAYS, getEndDateLabel } from "@food-swap/shared/dates";
import type { ListingResponse } from "@food-swap/shared/types";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";
import { GiftIcon, RepeatIcon, TimerIcon, TimerOffIcon } from "@/lib/icons";
import { cn } from "@/lib/utils";

type EndDatePillProps = {
	/** Calendar days until the end date (0 = today, negative = ended). */
	daysLeft: number;
	endDate: string;
};

/** "Noch 2 Tage", "Läuft heute ab" or "Abgelaufen" on a listing's photo; nothing before the last week. */
export function EndDatePill({ daysLeft, endDate }: EndDatePillProps) {
	const mutedForeground = useThemeColor("--muted-foreground");
	if (daysLeft > ENDING_SOON_DAYS) return null;

	const Icon = daysLeft < 0 ? TimerOffIcon : TimerIcon;

	return (
		<PhotoPill
			icon={<Icon size={12} color={mutedForeground} />}
			label={getEndDateLabel(daysLeft, endDate)}
			// Less space before the icon, so the longest label fits on phones 360 wide
			className="bg-card pl-1.5"
			textClassName="text-muted-foreground"
		/>
	);
}

/** "Reserviert" or "Deaktiviert" on a listing card's photo; the detail screen has a sentence instead. */
export function StatusPill({ label }: { label: string }) {
	return <PhotoPill label={label} className="bg-background" textClassName="text-foreground" />;
}

/** On the map's preview card, the listing card and the detail screen. */
const TYPE_PILL_SIZES = {
	small: { pill: "h-5 w-7", icon: 12 },
	medium: { pill: "h-7 w-10", icon: 16 },
	large: { pill: "h-9 gap-1.5 px-3", icon: 18 },
};

type TypePillProps = {
	type: ListingResponse["type"];
	/** `medium` and `large` are as high as the Favoriten button next to them; `large` adds the word */
	size?: keyof typeof TYPE_PILL_SIZES;
};

/** The icon for "Tauschen" or "Verschenken" on a listing's photo. */
export function TypePill({ type, size = "medium" }: TypePillProps) {
	const { t } = useTranslation();
	const foreground = useThemeColor("--foreground");
	const { pill, icon } = TYPE_PILL_SIZES[size];
	const label = t(`listings.type.${type}`);
	const Icon = type === "swap" ? RepeatIcon : GiftIcon;

	return (
		<View
			accessible
			accessibilityLabel={label}
			className={cn(
				"flex-row items-center justify-center rounded-full bg-background shadow-sm",
				pill,
			)}
		>
			<Icon size={icon} color={foreground} />
			{size === "large" && (
				<Text className="font-medium text-sm text-foreground">{label}</Text>
			)}
		</View>
	);
}

type PhotoPillProps = {
	icon?: ReactNode;
	label: string;
	className: string;
	textClassName: string;
};

function PhotoPill({ icon, label, className, textClassName }: PhotoPillProps) {
	return (
		<View
			className={cn(
				"flex-row items-center gap-1 rounded-full px-2 py-0.5 shadow-sm",
				className,
			)}
		>
			{icon}
			<Text className={cn("font-medium text-xs", textClassName)}>{label}</Text>
		</View>
	);
}
