import { formatPlace } from "@food-swap/shared/places";
import { useLocalSearchParams } from "expo-router";

import { ListingsList } from "@/components/listings/ListingsList";
import { SearchTrigger } from "@/components/search/SearchTrigger";
import { usePlace } from "@/hooks/usePlace";
import { formatResultCount } from "@/lib/listing";

export default function SearchResults() {
	// The search comes in the URL, like on the web (?term=…&place=…), so the modal can change it later
	const { term = "", place } = useLocalSearchParams<{ term?: string; place?: string }>();
	// The URL only has the place's slug; the count names the whole place
	const { data: searchedPlace } = usePlace(place);

	return (
		<ListingsList
			term={term}
			place={place}
			hasNativeHeader
			emptyText="Keine Angebote gefunden. Versuche, deine Suche anzupassen."
			formatCount={(total) =>
				formatResultCount(total, term, searchedPlace && formatPlace(searchedPlace))
			}
			countAboveSort
			// Opens the form with the current search, to change it
			header={<SearchTrigger term={term} place={place} placeholder="Suche anpassen" />}
		/>
	);
}
