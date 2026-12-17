import { parseRadius } from "@food-swap/shared/radius";
import { useLocalSearchParams, useRouter } from "expo-router";
import { View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import { OfflineBanner } from "@/components/OfflineBanner";
import { SearchBar } from "@/components/search/SearchBar";
import { usePlace } from "@/hooks/usePlace";

export default function Search() {
	const router = useRouter();
	// Prefilled when opened from the results screen with the current search
	const {
		term = "",
		place: placeSlug,
		radius: radiusParam,
		category,
	} = useLocalSearchParams<{
		term?: string;
		place?: string;
		radius?: string;
		category?: string;
	}>();
	// The URL only has the place's slug; the field shows the whole place
	const { data: place } = usePlace(placeSlug);
	const radius = parseRadius(radiusParam);

	// The scroll view must be the screen's first child, so iOS adds the bottom inset itself
	// (contentInsetAdjustmentBehavior)
	return (
		<View className="flex-1 bg-background">
			<KeyboardAwareScrollView
				className="flex-1 bg-background"
				contentContainerClassName="p-6"
				contentInsetAdjustmentBehavior="automatic"
				// With the keyboard open, "Suchen" works with the first tap instead of only closing it
				keyboardShouldPersistTaps="handled"
				// Room for the place results below the focused field
				bottomOffset={160}
			>
				<SearchBar
					defaultTerm={term}
					defaultPlace={place}
					defaultRadius={radius}
					defaultCategory={category}
					autoFocus
					onSearch={(search) =>
						// Back to the open results screen with the new search; otherwise the results
						// screen takes the modal's place
						router.dismissTo({
							pathname: "/search-results",
							params: search,
						})
					}
				/>
			</KeyboardAwareScrollView>
			<OfflineBanner header="opaque" />
		</View>
	);
}
