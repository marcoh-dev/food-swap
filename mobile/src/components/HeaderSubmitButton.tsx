import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Platform, Pressable } from "react-native";

import { Text } from "@/components/ui/text";
import { useThemeColor } from "@/hooks/useThemeColor";
import { cn } from "@/lib/utils";

type Props = {
	onPress: () => void;
	disabled?: boolean;
	/** Shows a spinner instead, e.g. while saving; also disables the button. */
	busy?: boolean;
	/** The text on Android and for screen readers, e.g. "Erstellen". */
	label?: string;
};

/**
 * The submit button on the right of a form modal's header, as each platform's own apps do it: a ✓ on
 * iOS (the same size as `CloseButton` on the left), the label as text on Android.
 */
export function HeaderSubmitButton({ onPress, disabled = false, busy = false, label }: Props) {
	const { t } = useTranslation();
	const text = label ?? t("common.save");
	const foreground = useThemeColor("--foreground");
	const mutedForeground = useThemeColor("--muted-foreground");
	const isDisabled = disabled || busy;

	let content;
	if (busy) {
		content = <ActivityIndicator color={mutedForeground} />;
	} else if (Platform.OS === "ios") {
		content = (
			<SymbolView
				name="checkmark"
				tintColor={isDisabled ? mutedForeground : foreground}
				size={17}
			/>
		);
	} else {
		content = (
			<Text className={cn("font-semibold", isDisabled && "text-muted-foreground")}>
				{text}
			</Text>
		);
	}

	return (
		<Pressable
			onPress={onPress}
			disabled={isDisabled}
			accessibilityRole="button"
			accessibilityLabel={text}
			accessibilityState={{ disabled: isDisabled, busy }}
			hitSlop={8}
			// Android: in line with the content (p-6) instead of the header's 16 dp margin
			className={Platform.select({ android: "mr-2" })}
		>
			{content}
		</Pressable>
	);
}
