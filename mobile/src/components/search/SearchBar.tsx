import { useState } from "react";
import { Keyboard, View } from "react-native";

import { TermSearch } from "@/components/search/TermSearch";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";

export type Search = {
	term: string;
};

type Props = {
	onSearch: (search: Search) => void;
	/** The current search, when the form is opened again from the results */
	defaultTerm?: string;
	autoFocus?: boolean;
};

export function SearchBar({ onSearch, defaultTerm = "", autoFocus }: Props) {
	const [termInput, setTermInput] = useState(defaultTerm);

	function submitSearch() {
		onSearch({ term: termInput.trim() });
		Keyboard.dismiss();
	}

	return (
		<View className="gap-2">
			<TermSearch
				value={termInput}
				onChangeText={setTermInput}
				onSubmit={submitSearch}
				// In the form, the cross only empties the field; the search runs with "Suchen"
				onClear={() => setTermInput("")}
				autoFocus={autoFocus}
			/>
			<Button onPress={submitSearch}>
				<Text>Suchen</Text>
			</Button>
		</View>
	);
}
