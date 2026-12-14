import { Button, Host, Menu, RNHostView } from "@expo/ui/swift-ui";
import { accessibilityLabel } from "@expo/ui/swift-ui/modifiers";
import { PHOTO_MOVES, type PhotoMove, photoMovesFor } from "@food-swap/shared/photo-moves";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { MOVE_ICONS, PhotoMovesMenuButton } from "@/components/listings/PhotoMovesMenuButton";

type Props = {
	/** The photo's place, counted from 0 */
	index: number;
	count: number;
	onMove: (move: PhotoMove) => void;
};

/**
 * iOS: the native menu with the photo's moves, opened by the same "⋯" as on Android; top left on
 * the photo.
 */
export function PhotoMovesMenu({ index, count, onMove }: Props) {
	const { t } = useTranslation();
	return (
		<View className="absolute top-1 left-1">
			<Host matchContents>
				<Menu
					label={
						<RNHostView matchContents>
							{/* SwiftUI handles the tap; the button is only the look */}
							<View pointerEvents="none">
								<PhotoMovesMenuButton index={index} />
							</View>
						</RNHostView>
					}
					modifiers={[
						accessibilityLabel(t("listings.photos.move", { index: index + 1 })),
					]}
				>
					{photoMovesFor(index, count).map((move) => (
						<Button
							key={move}
							label={PHOTO_MOVES[move]}
							systemImage={MOVE_ICONS[move].ios}
							onPress={() => onMove(move)}
						/>
					))}
				</Menu>
			</Host>
		</View>
	);
}
