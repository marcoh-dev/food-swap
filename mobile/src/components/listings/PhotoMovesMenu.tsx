import { PHOTO_MOVES, type PhotoMove, photoMovesFor } from "@food-swap/shared/photo-moves";
import { SymbolView } from "expo-symbols";
import { View } from "react-native";

import { MOVE_ICONS, PhotoMovesMenuButton } from "@/components/listings/PhotoMovesMenuButton";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Text } from "@/components/ui/text";
import { useThemeColor } from "@/hooks/useThemeColor";

type Props = {
	/** The photo's place, counted from 0 */
	index: number;
	count: number;
	onMove: (move: PhotoMove) => void;
};

/**
 * Android: a dropdown with the photo's moves, for moving it without dragging; top left on the
 * photo.
 */
export function PhotoMovesMenu({ index, count, onMove }: Props) {
	const popoverForeground = useThemeColor("--popover-foreground");

	return (
		// The menu's own View would sit between the position and the button, and lose the left offset
		<DropdownMenu asChild>
			<View className="absolute top-1 left-1">
				<DropdownMenuTrigger asChild>
					<PhotoMovesMenuButton index={index} />
				</DropdownMenuTrigger>

				<DropdownMenuContent align="start">
					{photoMovesFor(index, count).map((move) => (
						<DropdownMenuItem key={move} onPress={() => onMove(move)}>
							<SymbolView
								name={MOVE_ICONS[move]}
								tintColor={popoverForeground}
								size={18}
							/>
							<Text>{PHOTO_MOVES[move]}</Text>
						</DropdownMenuItem>
					))}
				</DropdownMenuContent>
			</View>
		</DropdownMenu>
	);
}
