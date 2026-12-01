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
	/** The current place, when the form is opened again from the results; may arrive after opening */
	defaultPlace?: Place;
	autoFocus?: boolean;
};

export function SearchBar({ onSearch, defaultTerm = "", defaultPlace, autoFocus }: Props) {
	const [termInput, setTermInput] = useState(defaultTerm);
	// The text in the place field and the place picked from its results; typing again unselects it
	const [placeQuery, setPlaceQuery] = useState(defaultPlace ? formatPlace(defaultPlace) : "");
	const [place, setPlace] = useState<Place | null>(defaultPlace ?? null);

	// The place is loaded after the form opens: it's filled in when it arrives, unless the field
	// was already typed in
	const [shownDefaultPlace, setShownDefaultPlace] = useState(defaultPlace);
	if (defaultPlace !== shownDefaultPlace) {
		setShownDefaultPlace(defaultPlace);
		if (defaultPlace && !placeQuery) {
			setPlace(defaultPlace);
			setPlaceQuery(formatPlace(defaultPlace));
		}
	}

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
