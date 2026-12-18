import { CHAT_MESSAGE_MAX_LENGTH } from "@food-swap/shared/chat-messages";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";
import { TextInput, View } from "react-native";

import { Button } from "@/components/ui/button";
import { useThemeColor } from "@/hooks/useThemeColor";

type ChatInputProps = {
	value: string;
	onChangeText: (value: string) => void;
	onSend: () => void;
	canSend: boolean;
	placeholder: string;
};

/** A message field that grows with its text, and a send button next to it. */
export function ChatInput({ value, onChangeText, onSend, canSend, placeholder }: ChatInputProps) {
	const { t } = useTranslation();
	const primaryForeground = useThemeColor("--primary-foreground");
	const mutedForeground = useThemeColor("--muted-foreground");

	return (
		<View className="flex-row items-end gap-2">
			{/* The box draws the field and centres one line; a multi-line text input on iOS keeps
			    a single line at the top otherwise, whatever its padding */}
			<View className="max-h-32 min-h-10 flex-1 justify-center rounded-md border border-input bg-background px-3 py-2 shadow-sm shadow-black/5 sm:min-h-9 dark:bg-input/30">
				<TextInput
					// The same text size as the messages. p-0: Android adds padding to multi-line inputs
					className="max-h-28 p-0 font-normal text-base leading-5 text-foreground"
					placeholderTextColor={mutedForeground}
					multiline
					maxLength={CHAT_MESSAGE_MAX_LENGTH}
					placeholder={placeholder}
					accessibilityLabel={t("chats.input.label")}
					value={value}
					onChangeText={onChangeText}
				/>
			</View>
			<Button
				size="icon"
				className="rounded-full"
				disabled={!canSend}
				accessibilityLabel={t("chats.input.send")}
				onPress={onSend}
			>
				<SymbolView
					name={{ ios: "arrow.right", android: "send" }}
					size={18}
					tintColor={primaryForeground}
				/>
			</Button>
		</View>
	);
}
