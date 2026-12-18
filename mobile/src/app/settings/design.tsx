import type { SymbolViewProps } from "expo-symbols";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { RequireLogin } from "@/components/RequireLogin";
import { ThemeChoiceRow } from "@/components/settings/ThemeChoiceRow";
import { useThemePreference } from "@/hooks/useThemePreference";
import { THEME_PREFERENCES, type ThemePreference } from "@/lib/themePreference";

const LABEL_KEYS = {
	system: "profile.settings.design.system",
	light: "profile.settings.design.light",
	dark: "profile.settings.design.dark",
} as const satisfies Record<ThemePreference, string>;

const ICONS = {
	system: { ios: "circle.lefthalf.filled", android: "contrast" },
	light: { ios: "sun.max", android: "light_mode" },
	dark: { ios: "moon", android: "dark_mode" },
} as const satisfies Record<ThemePreference, SymbolViewProps["name"]>;

export default function Design() {
	return (
		<RequireLogin>
			<DesignContent />
		</RequireLogin>
	);
}

function DesignContent() {
	const { t } = useTranslation();
	const { preference, setPreference } = useThemePreference();

	return (
		<View className="flex-1 bg-background px-5 pt-4">
			<View className="overflow-hidden rounded-xl bg-card">
				{THEME_PREFERENCES.map((choice, index) => (
					<View
						key={choice}
						className={index > 0 ? "border-t-[0.5px] border-border" : undefined}
					>
						<ThemeChoiceRow
							label={t(LABEL_KEYS[choice])}
							icon={ICONS[choice]}
							selected={choice === preference}
							onPress={() => setPreference(choice)}
						/>
					</View>
				))}
			</View>
		</View>
	);
}
