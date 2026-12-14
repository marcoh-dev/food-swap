import { SymbolView } from "expo-symbols";
import { Platform, Pressable } from "react-native";

import { Text } from "@/components/ui/text";
import { useThemeColor } from "@/hooks/useThemeColor";

type Props = {
	label: string;
	onPress: () => void;
};

export function SettingsRow({ label, onPress }: Props) {
	const mutedForeground = useThemeColor("--muted-foreground");

	return (
		<Pressable
			accessibilityRole="button"
			onPress={onPress}
			className="flex-row items-center justify-between border-b-[0.5px] border-border py-3"
		>
			<Text>{label}</Text>
			<SymbolView
				name={{ ios: "chevron.right", android: "chevron_right" }}
				size={Platform.select({ ios: 12, android: 20 })}
				tintColor={mutedForeground}
			/>
		</Pressable>
	);
}
