import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useIsOnline } from "@/hooks/useIsOnline";
import { useLogOut } from "@/hooks/useLogOut";
import { useLogoutEverywhere } from "@/hooks/useLogoutEverywhere";
import { useNotificationsAllowed } from "@/hooks/useNotificationsAllowed";
import { changeNotificationSettings, PUSH_SUPPORTED } from "@/lib/pushNotifications";

/** Notifications, logging out and logging out everywhere. */
export function AccountActions() {
	const { t } = useTranslation();
	const logOut = useLogOut();
	const logoutEverywhere = useLogoutEverywhere();
	const isOnline = useIsOnline();

	return (
		<>
			{PUSH_SUPPORTED && <NotificationsSetting />}
			<Button variant="outline" disabled={logOut.isPending} onPress={() => logOut.mutate()}>
				<Text>{t("profile.logout")}</Text>
			</Button>
			<View className="gap-2">
				<Button
					variant="outline"
					disabled={!isOnline || logoutEverywhere.isPending}
					onPress={() => logoutEverywhere.mutate()}
				>
					<Text>{t("profile.logoutEverywhere.button")}</Text>
				</Button>
				<Text variant="muted">{t("profile.logoutEverywhere.hint")}</Text>
				{logoutEverywhere.isError && (
					<Text className="text-destructive">{t("toasts.logoutEverywhereError")}</Text>
				)}
			</View>
		</>
	);
}

function NotificationsSetting() {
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
