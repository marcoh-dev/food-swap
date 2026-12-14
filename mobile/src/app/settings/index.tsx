import { Stack, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";
import { Platform, Pressable, View } from "react-native";

import { AccountActions } from "@/components/profile/AccountActions";
import { Text } from "@/components/ui/text";
import { useThemeColor } from "@/hooks/useThemeColor";

export default function Settings() {
	const { t } = useTranslation();
	const router = useRouter();
	const mutedForeground = useThemeColor("--muted-foreground");
	const pageColor = useThemeColor("--card");
	return (
		<View className="flex-1 bg-card">
			<Stack.Screen options={{ headerStyle: { backgroundColor: pageColor } }} />
			<View className="mt-2 flex-1 gap-9 rounded-t-[26px] bg-background px-5 pt-4">
				<View className="gap-6">
					<Text variant="h3">{t("profile.settings.account")}</Text>
					<Pressable
						accessibilityRole="button"
						onPress={() => router.push("/profile/edit")}
						className="flex-row items-center justify-between border-b-[0.5px] border-border pb-2"
					>
						<Text>{t("profile.settings.personalInfo")}</Text>
						<SymbolView
							name={{ ios: "chevron.right", android: "chevron_right" }}
							size={Platform.select({ ios: 12, android: 20 })}
							tintColor={mutedForeground}
						/>
					</Pressable>
				</View>
				<View className="mt-auto gap-4 pb-safe-offset-4">
					<AccountActions />
				</View>
			</View>
		</View>
	);
}
