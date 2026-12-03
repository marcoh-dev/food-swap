import type { Category } from "@food-swap/shared/types";
import { HugeiconsIcon } from "@hugeicons/react-native";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/text";
import { useThemeColor } from "@/hooks/useThemeColor";
import { getCategoryIcon } from "@/lib/categoryIcons";

type Props = {
	category: Category;
	onPress: () => void;
};

export function CategoryIcon({ category, onPress }: Props) {
	// The Icon wants a colour value, not a class name, so it's read from the theme
	const iconColor = useThemeColor("--category-foreground");

	return (
		<Pressable
			onPress={onPress}
			accessibilityRole="button"
			accessibilityLabel={category.name}
			className="w-20 items-center gap-1 active:opacity-70"
		>
			<View className="size-16 items-center justify-center rounded-xl bg-category">
				<HugeiconsIcon icon={getCategoryIcon(category.slug)} size={40} color={iconColor} />
			</View>
			<Text numberOfLines={2} className="text-center font-semibold text-sm">
				{category.name}
			</Text>
		</Pressable>
	);
}
