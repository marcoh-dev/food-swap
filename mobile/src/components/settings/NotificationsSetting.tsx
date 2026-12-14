import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useNotificationsAllowed } from "@/hooks/useNotificationsAllowed";
import { changeNotificationSettings } from "@/lib/pushNotifications";

export function NotificationsSetting() {
	const { t } = useTranslation();
	const { allowed, refresh } = useNotificationsAllowed();

	return (
		<View className="gap-2">
			<Button
				variant="outline"
				onPress={() => {
					void changeNotificationSettings().then(() => refresh());
				}}
			>
				<Text>
					{allowed === undefined
						? t("profile.notifications.label")
						: allowed
							? t("profile.notifications.disable")
							: t("profile.notifications.enable")}
				</Text>
			</Button>
			{allowed !== undefined && (
				<Text variant="muted">
					{allowed
						? t("profile.notifications.enabled")
						: t("profile.notifications.disabled")}
				</Text>
			)}
		</View>
	);
}
