import { Host, Icon, ListItem, ModalBottomSheet, Text } from "@expo/ui/jetpack-compose";
import { clickable, padding } from "@expo/ui/jetpack-compose/modifiers";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";

import { PHOTO_SOURCES, type PhotoSource } from "@/lib/photos";

// Material Symbols as Android vector drawables
const ICONS: Record<PhotoSource, number> = {
	library: require("@/../assets/icons/photo_library.xml") as number,
	camera: require("@/../assets/icons/photo_camera.xml") as number,
};

type Props = {
	onSelect: (source: PhotoSource) => void;
	/** The button that opens the sheet, given the function that opens it. */
	children: (open: () => void) => ReactNode;
};

/** Asks where a new photo comes from, in a native bottom sheet in the system colours. */
export function PhotoSourceSheet({ onSelect, children }: Props) {
	const { t } = useTranslation();
	const [isOpen, setIsOpen] = useState(false);

	function select(source: PhotoSource) {
		setIsOpen(false);
		onSelect(source);
	}

	return (
		<>
			{children(() => setIsOpen(true))}
			{isOpen && (
				// Out of the layout, so the button's row doesn't grow while the sheet is open
				<Host matchContents style={{ position: "absolute" }}>
					<ModalBottomSheet onDismissRequest={() => setIsOpen(false)}>
						<Text
							style={{ typography: "titleMedium" }}
							modifiers={[padding(16, 0, 16, 8)]}
						>
							{t("listings.photos.add")}
						</Text>
						{PHOTO_SOURCES.map(({ source, label }) => (
							<ListItem
								key={source}
								// Without it, the items get a second grey tone on the sheet
								colors={{ containerColor: "transparent" }}
								modifiers={[clickable(() => select(source))]}
							>
								<ListItem.LeadingContent>
									<Icon source={ICONS[source]} />
								</ListItem.LeadingContent>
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
