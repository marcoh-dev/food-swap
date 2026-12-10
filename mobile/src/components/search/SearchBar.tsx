import { formatPlace } from "@food-swap/shared/places";
import type { Place } from "@food-swap/shared/types";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Keyboard, View } from "react-native";

import { PlacePicker } from "@/components/PlacePicker";
import { TermSearch } from "@/components/search/TermSearch";
import { Select } from "@/components/Select";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useCategories } from "@/hooks/useCategories";

const ALL_CATEGORIES = "all";

export type Search = {
	term: string;
	/** The selected place's slug */
	place?: string;
	/** The selected category's slug */
	category?: string;
};

type Props = {
	onSearch: (search: Search) => void;
	/** The current search, when the form is opened again from the results */
	defaultTerm?: string;
	/** The current place, when the form is opened again from the results; may arrive after opening */
	defaultPlace?: Place;
	/** The current category's slug, when the form is opened again from the results */
	defaultCategory?: string;
	autoFocus?: boolean;
};

export function SearchBar({
	onSearch,
	defaultTerm = "",
	defaultPlace,
	defaultCategory = "",
	autoFocus,
}: Props) {
	const { t } = useTranslation();
	const [termInput, setTermInput] = useState(defaultTerm);
	// The text in the place field and the place picked from its results; typing again unselects it
	const [placeQuery, setPlaceQuery] = useState(defaultPlace ? formatPlace(defaultPlace) : "");
	const [place, setPlace] = useState<Place | null>(defaultPlace ?? null);
	const [category, setCategory] = useState(defaultCategory);
	const { data: categories } = useCategories();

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
			...(category && { category }),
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
			{categories && (
				<Select
					label={t("listings.filter.category")}
					options={[
						{ value: ALL_CATEGORIES, label: t("listings.filter.allCategories") },
						...categories?.map((item) => ({ value: item.slug, label: item.name })),
					]}
					value={category || ALL_CATEGORIES}
					onValueChange={(value) => setCategory(value === ALL_CATEGORIES ? "" : value)}
				/>
			)}
			<Button onPress={submitSearch}>
				<Text>{t("listings.search.submit")}</Text>
			</Button>
		</View>
	);
}
