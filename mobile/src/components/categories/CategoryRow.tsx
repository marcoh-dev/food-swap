import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { FlatList, View } from "react-native";

import { CategoryIcon } from "@/components/categories/CategoryIcon";
import { Text } from "@/components/ui/text";
import { useCategories } from "@/hooks/useCategories";

export function CategoryRow() {
	const { t } = useTranslation();
	const router = useRouter();
	const { data: categories } = useCategories();

	if (!categories?.length) return null;

	return (
		<View className="gap-1">
			<Text variant="h2" className="font-heading text-section">
				{t("listings.filter.allCategories")}
			</Text>
			<FlatList
				className="-mx-6"
				contentContainerClassName="gap-2 pr-6 pl-4"
				data={categories}
				keyExtractor={(category) => category.id}
				horizontal
				showsHorizontalScrollIndicator={false}
				// Off, so a tap on the iOS status bar scrolls the screen's list, see Carousel
				scrollsToTop={false}
				renderItem={({ item }) => (
					<CategoryIcon
						category={item}
						onPress={() =>
							router.push({
								pathname: "/search-results",
								params: { category: item.slug },
							})
						}
					/>
				)}
			/>
		</View>
	);
}
