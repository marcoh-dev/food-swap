import { TIME_ZONE } from "@food-swap/shared/dates";
import type { User } from "@food-swap/shared/types";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

const OPTICAL_OFFSET: Record<string, string> = {
	J: "-translate-x-[2px]",
};

export function ProfileHeader({ profile, action }: { profile: User; action?: ReactNode }) {
	const year = new Date(profile.createdAt).toLocaleDateString("de-DE", {
		year: "numeric",
		timeZone: TIME_ZONE,
	});
	const displayName = profile.name ?? profile.username;
	const initial = displayName.charAt(0).toUpperCase();
	const { t } = useTranslation();

	return (
		<View className="items-center gap-1">
			<View className="w-full justify-center">
				<Text variant="h2" numberOfLines={2} className="mx-14 text-center">
					{displayName}
				</Text>
				{action && (
					<View className="absolute inset-y-0 right-0 justify-center">{action}</View>
				)}
			</View>
			<Text variant="muted">{t("profile.memberSince", { year })}</Text>
			<View className="mt-4 size-[86px] items-center justify-center rounded-full bg-secondary">
				<Text
					variant="h1"
					className={cn("text-secondary-foreground", OPTICAL_OFFSET[initial])}
				>
					{initial}
				</Text>
			</View>
		</View>
	);
}
