import { useLocalSearchParams } from "expo-router";

import { ListingsList } from "@/components/listings/ListingsList";
import { Text } from "@/components/ui/text";
import { formatListingCount } from "@/lib/listing";

export default function SearchResults() {
	// The search comes in the URL, like on the web (?term=…), so the modal can change it later
	const { term = "" } = useLocalSearchParams<{ term?: string }>();

	return (
		<ListingsList
			term={term}
			hasNativeHeader
			showCountHeading={false}
			emptyText="Keine Angebote gefunden. Versuche, deine Suche anzupassen."
			header={(total) =>
				total === undefined ? null : (
					<Text variant="muted">
						{formatListingCount(total)}
						{term ? ` für „${term}“` : null}
					</Text>
				)
			}
		/>
	);
}
