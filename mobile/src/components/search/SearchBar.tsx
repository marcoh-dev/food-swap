import { formatPlace } from "@food-swap/shared/places";
import type { Place } from "@food-swap/shared/types";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Keyboard, View } from "react-native";

import { PlacePicker } from "@/components/PlacePicker";
import { RadiusSlider } from "@/components/search/RadiusSlider";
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
	/** The radius around the place in km; without it, only the place's own area */
	radius?: number;
	/** The selected category's slug */
	category?: string;
};

type Props = {
	onSearch: (search: Search) => void;
	/** The current search, when the form is opened again from the results */
	defaultTerm?: string;
	/** The current place, when the form is opened again from the results; may arrive after opening */
	defaultPlace?: Place;
	/** The current radius in km, when the form is opened again from the results */
	defaultRadius?: number;
	/** The current category's slug, when the form is opened again from the results */
	defaultCategory?: string;
	autoFocus?: boolean;
};

export function SearchBar({
	onSearch,
	defaultTerm = "",
	defaultPlace,
	defaultRadius,
	defaultCategory = "",
	autoFocus,
}: Props) {
	const { t } = useTranslation();
	const [termInput, setTermInput] = useState(defaultTerm);
	// The text in the place field and the place picked from its results; typing again unselects it
	const [placeQuery, setPlaceQuery] = useState(defaultPlace ? formatPlace(defaultPlace) : "");
	const [place, setPlace] = useState<Place | null>(defaultPlace ?? null);
	const [radius, setRadius] = useState(defaultRadius);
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
			...(place && radius && { radius }),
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
					// Without a place, the radius starts again at "Ganzes Gebiet"
					if (!value) setRadius(undefined);
				}}
				onSelect={(selected) => {
					setPlace(selected);
					setPlaceQuery(formatPlace(selected));
					Keyboard.dismiss();
				}}
			/>
			<RadiusSlider radius={radius} onValueChange={setRadius} disabled={!place} />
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
