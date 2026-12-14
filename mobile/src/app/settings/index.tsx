import { Stack, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { RequireLogin } from "@/components/RequireLogin";
import { LogoutSheet } from "@/components/settings/LogoutSheet";
import { NotificationsSetting } from "@/components/settings/NotificationsSetting";
import { SettingsRow } from "@/components/settings/SettingsRow";
import { SettingsSection } from "@/components/settings/SettingsSection";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useIsOnline } from "@/hooks/useIsOnline";
import { useLogOut } from "@/hooks/useLogOut";
import { useLogoutEverywhere } from "@/hooks/useLogoutEverywhere";
import { useThemeColor } from "@/hooks/useThemeColor";
import { PUSH_SUPPORTED } from "@/lib/pushNotifications";

export default function Settings() {
	return (
		<RequireLogin>
			<SettingsContent />
		</RequireLogin>
	);
}

function SettingsContent() {
	const { t } = useTranslation();
	const router = useRouter();
	const pageColor = useThemeColor("--card");
	const isOnline = useIsOnline();
	const logOut = useLogOut();
	const logoutEverywhere = useLogoutEverywhere();
	const canLogOutEverywhere = isOnline && !logoutEverywhere.isPending;

	return (
		<View className="flex-1 bg-card">
			<Stack.Screen options={{ headerStyle: { backgroundColor: pageColor } }} />
			<View className="mt-2 flex-1 gap-9 rounded-t-[26px] bg-background px-5 pt-4">
				<SettingsSection title={t("profile.settings.account")}>
					<SettingsRow
						label={t("profile.settings.personalInfo")}
						onPress={() => router.push("/profile/edit")}
					/>
				</SettingsSection>
				{PUSH_SUPPORTED && (
					<SettingsSection title={t("profile.settings.device")}>
						<NotificationsSetting />
					</SettingsSection>
				)}
				<View className="mt-auto gap-4 pb-safe-offset-4">
					<LogoutSheet
						onLogOut={() => logOut.mutate()}
						onLogOutEverywhere={
							canLogOutEverywhere ? () => logoutEverywhere.mutate() : undefined
						}
					>
						{(open) => (
							<Button
								variant="outline"
								className="border-destructive"
								disabled={logOut.isPending}
								onPress={open}
							>
								<Text className="text-destructive">{t("profile.logout")}</Text>
							</Button>
						)}
					</LogoutSheet>
					{logoutEverywhere.isError && (
						<Text className="text-destructive">
							{t("toasts.logoutEverywhereError")}
						</Text>
					)}
				</View>
			</View>
		</View>
	);
}
