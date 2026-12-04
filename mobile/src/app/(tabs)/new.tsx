import { Image } from "expo-image";
import { StyleSheet } from "react-native";

import { useTabSnapshot } from "@/lib/tabSnapshot";

// The Neu tab only shows below the listing form, which useNewListingTab opens as a modal. It shows
// a recent screenshot of the previous tab, so the form seems to open over that tab
export default function New() {
	const snapshot = useTabSnapshot();

	if (!snapshot) return null;
	return (
		<Image
			source={snapshot}
			style={StyleSheet.absoluteFill}
			contentFit="cover"
			contentPosition="top"
		/>
	);
}
