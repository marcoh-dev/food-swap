import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";
import { Alert, Platform, Pressable } from "react-native";

import { useThemeColor } from "@/hooks/useThemeColor";

type DeleteChatButtonProps = {
	onDelete: () => void;
	disabled: boolean;
};

/** Header button that asks before deleting a chat, with the same texts as the web. */
export function DeleteChatButton({ onDelete, disabled }: DeleteChatButtonProps) {
	const { t } = useTranslation();
	const foreground = useThemeColor("--foreground");
	const mutedForeground = useThemeColor("--muted-foreground");

	function confirm() {
		Alert.alert(t("chats.delete.question"), t("chats.delete.text"), [
			{ text: t("common.cancel"), style: "cancel" },
			{ text: t("chats.delete.confirm"), style: "destructive", onPress: onDelete },
		]);
	}

	return (
		<Pressable
			onPress={confirm}
			disabled={disabled}
			accessibilityRole="button"
			accessibilityLabel={t("chats.delete.label")}
			accessibilityState={{ disabled }}
			hitSlop={8}
		>
			<SymbolView
				name={{ ios: "trash", android: "delete" }}
				tintColor={disabled ? mutedForeground : foreground}
				size={Platform.select({ ios: 17, default: 24 })}
			/>
		</Pressable>
	);
}
