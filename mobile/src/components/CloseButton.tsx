import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";
import { Platform, Pressable } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";

export function CloseButton() {
	const { t } = useTranslation();
	const foreground = useThemeColor("--foreground");

	return (
		<Pressable
			onPress={() => router.back()}
			className={Platform.select({ android: "mr-8" })}
			accessibilityRole="button"
			accessibilityLabel={t("common.close")}
			hitSlop={8}
		>
			<SymbolView
				name={{ ios: "xmark", android: "close" }}
				tintColor={foreground}
				size={Platform.select({ ios: 17, default: 24 })}
			/>
		</Pressable>
	);
}
