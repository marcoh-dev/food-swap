import { Host, Menu, Picker, RNHostView, Text as SwiftUIText } from "@expo/ui/swift-ui";
import { accessibilityLabel, pickerStyle, tag } from "@expo/ui/swift-ui/modifiers";
import { SORT_LABELS } from "@food-swap/shared/sorting";
import type { SortOption } from "@food-swap/shared/types";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { SORT_OPTIONS, SortingMenuButton } from "@/components/SortingMenuButton";

type Props = {
	sort: SortOption;
	onSortChange: (sort: SortOption) => void;
	compact?: boolean;
	labels?: Record<SortOption, string>;
	/** The options to choose from; "Entfernung" only in a search with a place */
	options?: SortOption[];
};

/** iOS: the native menu, opened by the same button as the dropdown on Android. */
export function SortingMenu({
	sort,
	compact,
	labels = SORT_LABELS,
	options = SORT_OPTIONS,
	onSortChange,
}: Props) {
	const { t } = useTranslation();
	return (
		// In the scrolling list: SwiftUI would otherwise push the button out of the status bar area,
		// so it stays at the top until it scrolls away completely
		<Host matchContents ignoreSafeArea="container">
			<Menu
				label={
					<RNHostView matchContents>
						{/* SwiftUI handles the tap; the button is only the look */}
						<View pointerEvents="none">
							<SortingMenuButton sort={sort} compact={compact} labels={labels} />
						</View>
					</RNHostView>
				}
				modifiers={[accessibilityLabel(t("listings.sortLabel", { sort: labels[sort] }))]}
			>
				{/* An inline picker shows the options with a checkmark on the selected one */}
				<Picker
					selection={sort}
					onSelectionChange={onSortChange}
					modifiers={[pickerStyle("inline")]}
				>
					{options.map((option) => (
						<SwiftUIText key={option} modifiers={[tag(option)]}>
							{labels[option]}
						</SwiftUIText>
					))}
				</Picker>
			</Menu>
		</Host>
	);
}
