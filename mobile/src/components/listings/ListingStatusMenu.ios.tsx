import { Button, Divider, Host, Menu, RNHostView } from "@expo/ui/swift-ui";
import { accessibilityLabel, disabled as disabledModifier } from "@expo/ui/swift-ui/modifiers";
import { statusOrder, statusTransitions } from "@food-swap/shared/listing-status";
import type { ListingStatus } from "@food-swap/shared/types";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { ListingStatusMenuButton } from "@/components/listings/ListingStatusMenuButton";

type Props = {
	status: ListingStatus;
	onStatusChange: (status: ListingStatus) => void;
	onDelete: () => void;
	/** E.g. while a status change is running */
	disabled?: boolean;
};

/**
 * iOS: the native menu with the statuses and "Löschen", opened by the same button as the dropdown
 * on Android. Buttons instead of an inline picker (like the sorting menu), because a picker can't
 * disable single options.
 */
export function ListingStatusMenu({ status, onStatusChange, onDelete, disabled }: Props) {
	const { t } = useTranslation();

	// "Ausstehend" can't be changed, so the menu doesn't open
	if (status === "pending" || disabled) {
		return <ListingStatusMenuButton status={status} disabled />;
	}

	const allowedTargets = statusTransitions[status] ?? [];

	return (
		// In the scrolling page: SwiftUI would otherwise push the button out of the status bar area,
		// so it stays at the top until it scrolls away completely
		<Host matchContents ignoreSafeArea="container">
			<Menu
				label={
					<RNHostView matchContents>
						{/* SwiftUI handles the tap; the button is only the look */}
						<View pointerEvents="none">
							<ListingStatusMenuButton status={status} />
						</View>
					</RNHostView>
				}
				modifiers={[accessibilityLabel(`Status: ${t(`listings.status.${status}`)}`)]}
			>
				{statusOrder
					.filter((option) => option !== "pending")
					.map((option) => (
						<Button
							key={option}
							label={t(`listings.status.${option}`)}
							// Marks the current status, like the checkmark of a picker
							systemImage={option === status ? "checkmark" : undefined}
							onPress={() => {
								if (option !== status) onStatusChange(option);
							}}
							// Greyed out and announced as dimmed by VoiceOver
							modifiers={[
								disabledModifier(
									option !== status && !allowedTargets.includes(option),
								),
							]}
						/>
					))}
				<Divider />
				<Button
					label={t("listings.owner.delete")}
					role="destructive"
					systemImage="trash"
					onPress={onDelete}
				/>
			</Menu>
		</Host>
	);
}
