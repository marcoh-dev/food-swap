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

/** "Reserviert" or "Deaktiviert" on a listing's photo. */
export function StatusPill({ label }: { label: string }) {
	return <PhotoPill label={label} className="bg-background" textClassName="text-foreground" />;
}

type TypePillProps = {
	type: ListingResponse["type"];
	/** For the small photo of the map's preview card */
	small?: boolean;
};

/** The icon for "Tauschen" or "Verschenken" on a listing's photo, as large as the Favoriten button. */
export function TypePill({ type, small = false }: TypePillProps) {
	const { t } = useTranslation();
	const foreground = useThemeColor("--foreground");
	const size = small ? 12 : 16;

	return (
		<View
			accessible
			accessibilityLabel={t(`listings.type.${type}`)}
			className={cn(
				"items-center justify-center rounded-full bg-background shadow-sm",
				small ? "h-5 w-7" : "h-7 w-10",
			)}
		>
			<SymbolView
				name={LISTING_TYPE_ICONS[type]}
				// Android's swap icon is narrower than its gift, so it's drawn larger to look as wide
				size={Platform.OS === "android" && type === "swap" ? size * 1.1 : size}
				tintColor={foreground}
			/>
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
