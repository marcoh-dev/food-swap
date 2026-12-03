import { formatPlace } from "@food-swap/shared/places";
import { useLocalSearchParams } from "expo-router";

import { ListingsList } from "@/components/listings/ListingsList";
import { SearchTrigger } from "@/components/search/SearchTrigger";
import { useCategories } from "@/hooks/useCategories";
import { usePlace } from "@/hooks/usePlace";
import { formatResultCount } from "@/lib/listing";

export default function SearchResults() {
	// The search comes in the URL, like on the web (?term=…&place=…&category=…), so the modal can change it later
	const {
		term = "",
		place,
		category,
	} = useLocalSearchParams<{ term?: string; place?: string; category?: string }>();
	// The URL only has the place's slug; the count names the whole place
	const { data: searchedPlace } = usePlace(place);
	const { data: categories } = useCategories();
	const categoryName = categories?.find((c) => c.slug === category)?.name;

	return (
		<ListingsList
			term={term}
			place={place}
			category={category}
			hasNativeHeader
			emptyText="Keine Angebote gefunden. Versuche, deine Suche anzupassen."
			formatCount={(total) =>
				formatResultCount(
					total,
					term,
					searchedPlace && formatPlace(searchedPlace),
					categoryName,
				)
			}
			countAboveSort
			// Opens the form with the current search, to change it
			header={
				<SearchTrigger
					term={term}
					place={place}
					category={category}
					placeholder="Suche anpassen"
				/>
			}
		/>
	);
}
