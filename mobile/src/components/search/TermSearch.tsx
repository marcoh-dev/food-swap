import { SEARCH_TERM_MAX_LENGTH } from "@food-swap/shared/schemas/listing";
import { SymbolView } from "expo-symbols";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, type TextInputInstance } from "react-native";

import { TextField } from "@/components/TextField";
import { useThemeColor } from "@/hooks/useThemeColor";

type Props = {
	value: string;
	onChangeText: (text: string) => void;
	onSubmit: () => void;
	onClear: () => void;
	autoFocus?: boolean;
};

export function TermSearch({ value, onChangeText, onSubmit, onClear, autoFocus }: Props) {
	const { t } = useTranslation();
	const mutedForeground = useThemeColor("--muted-foreground");
	const inputRef = useRef<TextInputInstance>(null);

	// Like the place field below it: label, icon on the left, clear button on the right
	return (
		<TextField
			label={t("listings.search.term")}
			placeholder={t("listings.search.termPlaceholder")}
			ref={inputRef}
			autoFocus={autoFocus}
			value={value}
			onChangeText={onChangeText}
			onSubmitEditing={onSubmit}
			returnKeyType="search"
			maxLength={SEARCH_TERM_MAX_LENGTH}
			autoCorrect={false}
			icon={
				<SymbolView
					name={{ ios: "magnifyingglass", android: "search" }}
					size={16}
					tintColor={mutedForeground}
				/>
			}
			accessory={
				value ? (
					<Pressable
						onPress={() => {
							onClear();
							// Ready to type a new term right away (iOS would otherwise leave the field)
							inputRef.current?.focus();
						}}
						accessibilityRole="button"
						accessibilityLabel={t("listings.search.clearTerm")}
						hitSlop={8}
						className="h-10 w-11 items-center justify-center"
					>
						<SymbolView
							name={{ ios: "xmark.circle.fill", android: "cancel" }}
							size={18}
							tintColor={mutedForeground}
						/>
					</Pressable>
				) : undefined
			}
		/>
	);
}
