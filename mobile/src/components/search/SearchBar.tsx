import { formatPlace } from "@food-swap/shared/places";
import type { Place } from "@food-swap/shared/types";
import { useState } from "react";
import { Keyboard, View } from "react-native";

import { PlacePicker } from "@/components/PlacePicker";
import { TermSearch } from "@/components/search/TermSearch";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";

export type Search = {
	term: string;
	/** The selected place's slug */
	place?: string;
};

type Props = {
	onSearch: (search: Search) => void;
	/** The current search, when the form is opened again from the results */
	defaultTerm?: string;
	autoFocus?: boolean;
};

export function SearchBar({ onSearch, defaultTerm = "", autoFocus }: Props) {
	const [termInput, setTermInput] = useState(defaultTerm);
	// The text in the place field and the place picked from its results; typing again unselects it
	const [placeQuery, setPlaceQuery] = useState("");
	const [place, setPlace] = useState<Place | null>(null);

	function submitSearch() {
		onSearch({
			term: termInput.trim(),
			// Only a place picked from the results; text typed without picking one doesn't filter
			...(place && { place: place.slug }),
		});
		Keyboard.dismiss();
	}

	return (
		<View className="gap-4">
			<TermSearch
				value={termInput}
				onChangeText={setTermInput}
				onSubmit={submitSearch}
				// In the form, the cross only empties the field; the search runs with "Suchen"
				onClear={() => setTermInput("")}
				autoFocus={autoFocus}
			/>
			<PlacePicker
				query={placeQuery}
				selectedPlace={place}
				onQueryChange={(value) => {
					setPlaceQuery(value);
					setPlace(null);
				}}
				onSelect={(selected) => {
					setPlace(selected);
					setPlaceQuery(formatPlace(selected));
					Keyboard.dismiss();
				}}
			/>
			<Button onPress={submitSearch}>
				<Text>Suchen</Text>
			</Button>
		</View>
	);
}
