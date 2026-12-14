import { Host, ListItem, ModalBottomSheet, Text } from "@expo/ui/jetpack-compose";
import { clickable, padding } from "@expo/ui/jetpack-compose/modifiers";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { Linking } from "react-native";

import { MAP_SOURCES } from "@/lib/mapStyle";

type Props = {
	/** The button that opens the sheet, given the function that opens it. */
	children: (open: () => void) => ReactNode;
};

/**
 * The map's sources in a native bottom sheet in the system colours, like MapLibre's "i"; a tap
 * opens the page.
 */
export function MapSourcesSheet({ children }: Props) {
	const { t } = useTranslation();
	const [isOpen, setIsOpen] = useState(false);

	function select(url: string) {
		setIsOpen(false);
		void Linking.openURL(url);
	}

	return (
		<>
			{children(() => setIsOpen(true))}
			{isOpen && (
				// Out of the layout, so nothing on the map moves while the sheet is open
				<Host matchContents style={{ position: "absolute" }}>
					<ModalBottomSheet onDismissRequest={() => setIsOpen(false)}>
						<Text
							style={{ typography: "titleMedium" }}
							modifiers={[padding(16, 0, 16, 8)]}
						>
							{t("listings.map.sources")}
						</Text>
						{MAP_SOURCES.map(({ label, url }) => (
							<ListItem
								key={url}
								// Without it, the items get a second grey tone on the sheet
								colors={{ containerColor: "transparent" }}
								modifiers={[clickable(() => select(url))]}
							>
								<ListItem.HeadlineContent>
									<Text>{label}</Text>
								</ListItem.HeadlineContent>
							</ListItem>
						))}
					</ModalBottomSheet>
				</Host>
			)}
		</>
	);
}
