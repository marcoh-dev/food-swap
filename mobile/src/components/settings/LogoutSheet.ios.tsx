import { t } from "@food-swap/shared/i18n";
import type { ReactNode } from "react";
import { ActionSheetIOS } from "react-native";

type Props = {
	onLogOut: () => void;
	/** Without it, the sheet doesn't offer "Überall abmelden" (offline, or while it's running) */
	onLogOutEverywhere?: () => void;
	/** The button that opens the sheet, given the function that opens it. */
	children: (open: () => void) => ReactNode;
};

/** Asks which way to log out, in the native action sheet. */
export function LogoutSheet({ onLogOut, onLogOutEverywhere, children }: Props) {
	function open() {
		const choices = [
			{ label: t("profile.logout"), action: onLogOut },
			// Not offered offline or while its running: the native sheet can't grey out a choice
			...(onLogOutEverywhere
				? [{ label: t("profile.logoutEverywhere.button"), action: onLogOutEverywhere }]
				: []),
		];
		ActionSheetIOS.showActionSheetWithOptions(
			{
				options: [...choices.map(({ label }) => label), t("common.cancel")],
				destructiveButtonIndex: 0,
				cancelButtonIndex: choices.length,
			},
			(index) => {
				choices[index]?.action();
			},
		);
	}

	return children(open);
}
