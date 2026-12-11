import type { ListingStatus } from "@food-swap/shared/types";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";

import { Button, type ButtonProps } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useThemeColor } from "@/hooks/useThemeColor";
import { cn } from "@/lib/utils";

type Props = ButtonProps & {
	status: ListingStatus;
};

/** The button that opens the status menu, the same on iOS and Android. */
export function ListingStatusMenuButton({ status, className, ...props }: Props) {
	const { t } = useTranslation();
	const foreground = useThemeColor("--foreground");
	return (
		<Button
			// The dropdown trigger passes onPress and a ref here, so the menu opens
			{...props}
			variant="outline"
			className={cn("dark:bg-card-button", className)}
			accessibilityLabel={`Status: ${t(`listings.status.${status}`)}`}
		>
			<Text>{t(`listings.status.${status}`)}</Text>
			<SymbolView
				name={{ ios: "chevron.down", android: "keyboard_arrow_down" }}
				size={16}
				weight="light"
				tintColor={foreground}
			/>
		</Button>
	);
}
