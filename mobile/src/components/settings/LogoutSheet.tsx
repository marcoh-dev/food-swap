import { Host, ListItem, ModalBottomSheet, Text } from "@expo/ui/jetpack-compose";
import { clickable } from "@expo/ui/jetpack-compose/modifiers";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";

import { useThemeColor } from "@/hooks/useThemeColor";

type Props = {
	onLogOut: () => void;
	/** Without it, the sheet doesn't offer "Überall abmelden" (offline, or while it's running) */
	onLogOutEverywhere?: () => void;
	/** The button that opens the sheet, given the function that opens it. */
	children: (open: () => void) => ReactNode;
};

/** Asks where a new photo comes from, in a native bottom sheet in the system colours. */
export function LogoutSheet({ onLogOut, onLogOutEverywhere, children }: Props) {
	const { t } = useTranslation();
	const destructive = useThemeColor("--destructive");
	const [isOpen, setIsOpen] = useState(false);
	const choices = [
		{ label: t("profile.logout"), action: onLogOut },
		...(onLogOutEverywhere
			? [{ label: t("profile.logoutEverywhere.button"), action: onLogOutEverywhere }]
			: []),
	];

	function choose(action: () => void) {
		setIsOpen(false);
		action();
	}

	return (
		<>
			{children(() => setIsOpen(true))}
			{isOpen && (
				// Out of the layout, so the button's row doesn't grow while the sheet is open
				<Host matchContents style={{ position: "absolute" }}>
					<ModalBottomSheet onDismissRequest={() => setIsOpen(false)}>
						{choices.map(({ label, action }, index) => (
							<ListItem
								key={label}
								// Without it, the items get a second grey tone on the sheet
								colors={{ containerColor: "transparent" }}
								modifiers={[clickable(() => choose(action))]}
							>
								<ListItem.HeadlineContent>
									<Text color={index === 0 ? destructive : undefined}>
										{label}
									</Text>
								</ListItem.HeadlineContent>
							</ListItem>
						))}
						<ListItem
							colors={{ containerColor: "transparent" }}
							modifiers={[clickable(() => setIsOpen(false))]}
						>
							<ListItem.HeadlineContent>
								<Text>{t("common.cancel")}</Text>
							</ListItem.HeadlineContent>
						</ListItem>
					</ModalBottomSheet>
				</Host>
			)}
		</>
	);
}
