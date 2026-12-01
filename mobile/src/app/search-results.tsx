import { useLocalSearchParams } from "expo-router";

import { ListingsList } from "@/components/listings/ListingsList";
import { SearchField } from "@/components/search/SearchField";

export default function SearchResults() {
	// The search comes in the URL, like on the web (?term=…&place=…), so the modal can change it later
	const { term = "", place } = useLocalSearchParams<{ term?: string; place?: string }>();

	return (
		<ListingsList
			term={term}
			place={place}
			hasNativeHeader
			emptyText="Keine Angebote gefunden. Versuche, deine Suche anzupassen."
			// Shows the current search and opens the form with it, to change it
			header={<SearchField term={term} place={place} />}
		/>
	);
}
