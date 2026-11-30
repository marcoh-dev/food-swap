import { useLocalSearchParams, useRouter } from "expo-router";
import { ScrollView, View } from "react-native";

import { OfflineBanner } from "@/components/OfflineBanner";
import { SearchBar } from "@/components/search/SearchBar";

export default function Search() {
	const router = useRouter();
	// Prefilled when opened from the results screen with the current search
	const { term = "" } = useLocalSearchParams<{ term?: string }>();

	// Like the login: the scroll view must be the screen's first child, so iOS keeps the content
	// below the transparent header (contentInsetAdjustmentBehavior)
	return (
		<View className="flex-1 bg-background">
			<ScrollView
				className="flex-1 bg-background"
				contentContainerClassName="p-6"
				contentInsetAdjustmentBehavior="automatic"
				// With the keyboard open, "Suchen" works with the first tap instead of only closing it
				keyboardShouldPersistTaps="handled"
			>
				<SearchBar
					defaultTerm={term}
					autoFocus
					onSearch={(search) =>
						// Back to the open results screen with the new search; otherwise the results
						// screen takes the modal's place
						router.dismissTo({ pathname: "/search-results", params: search })
					}
				/>
			</ScrollView>
			<OfflineBanner header="native" />
		</View>
	);
}
