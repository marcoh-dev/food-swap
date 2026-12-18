import { SymbolView, type SymbolViewProps } from "expo-symbols";
import { Platform, Pressable } from "react-native";

import { Text } from "@/components/ui/text";
import { useThemeColor } from "@/hooks/useThemeColor";

type Props = {
	label: string;
	icon: SymbolViewProps["name"];
	selected: boolean;
	onPress: () => void;
};

/** One choice in a list where exactly one is selected; the chosen one has a check mark.*/
export function ThemeChoiceRow({ label, icon, selected, onPress }: Props) {
	const foreground = useThemeColor("--foreground");

	return (
		<Pressable
			accessibilityRole="radio"
			accessibilityState={{ checked: selected }}
			onPress={onPress}
			className="flex-row items-center gap-3 px-3 py-3"
		>
			<SymbolView name={icon} size={20} tintColor={foreground} />
			<Text className="flex-1">{label}</Text>
			{selected && (
				<SymbolView
					name={{ ios: "checkmark", android: "check" }}
					size={Platform.select({ ios: 16, android: 20 })}
					tintColor={foreground}
				/>
			)}
		</Pressable>
	);
}
