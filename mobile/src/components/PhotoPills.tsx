import { ENDING_SOON_DAYS, getEndDateLabel } from "@food-swap/shared/dates";
import type { ListingResponse } from "@food-swap/shared/types";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";
import { Platform, Text, View } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";
import { LISTING_TYPE_ICONS } from "@/lib/listing";
import { cn } from "@/lib/utils";

type EndDatePillProps = {
	/** Calendar days until the end date (0 = today, negative = ended). */
	daysLeft: number;
	endDate: string;
};

/** "Noch 2 Tage", "Läuft heute ab" or "Abgelaufen" on a listing's photo; nothing before the last week. */
export function EndDatePill({ daysLeft, endDate }: EndDatePillProps) {
	if (daysLeft > ENDING_SOON_DAYS) return null;

	return (
		<PhotoPill
			label={getEndDateLabel(daysLeft, endDate)}
			className="bg-card"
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

	return (
		<View
			accessible
			accessibilityLabel={label}
			className={cn(
				"flex-row items-center justify-center rounded-full bg-background shadow-sm",
				pill,
			)}
		>
			<SymbolView
				name={LISTING_TYPE_ICONS[type]}
				// Android's swap icon is narrower than its gift, so it's drawn larger to look as wide
				size={Platform.OS === "android" && type === "swap" ? icon * 1.1 : icon}
				tintColor={foreground}
			/>
			{size === "large" && (
				<Text className="font-medium text-sm text-foreground">{label}</Text>
			)}
		</View>
	);
}

type PhotoPillProps = { label: string; className: string; textClassName: string };

function PhotoPill({ label, className, textClassName }: PhotoPillProps) {
	return (
		<View className={cn("rounded-full px-2 py-0.5 shadow-sm", className)}>
			<Text className={cn("font-medium text-xs", textClassName)}>{label}</Text>
		</View>
	);
}
