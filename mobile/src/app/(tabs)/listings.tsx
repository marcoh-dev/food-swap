import { useState } from "react";
import { View } from "react-native";

import Carousel from "@/components/Carousel";
import { ListingsList } from "@/components/listings/ListingsList";
import { SearchBar } from "@/components/search/SearchBar";
import { Text } from "@/components/ui/text";

export default function Listings() {
	const [searchTerm, setSearchTerm] = useState("");

	return (
		<ListingsList
			term={searchTerm}
			emptyText={
				searchTerm
					? "Keine Angebote gefunden. Versuche, deine Suche anzupassen."
					: "Gerade gibt es keine Angebote."
			}
			header={
				<>
					<Text variant="h1">Food Swap</Text>
					<Carousel />
					<View className="gap-2">
						<Text variant="h2" className="font-heading text-section">
							Angebote finden
						</Text>
						<SearchBar onSearch={({ term }) => setSearchTerm(term)} />
					</View>
				</>
			}
		/>
	);
}
