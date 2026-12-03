import { useRouter } from "expo-router";
import { FlatList, View } from "react-native";

import { CategoryIcon } from "@/components/categories/CategoryIcon";
import { Text } from "@/components/ui/text";
import { useCategories } from "@/hooks/useCategories";

export function CategoryRow() {
	const router = useRouter();
	const { data: categories } = useCategories();

	if (!categories?.length) return null;

	return (
		<View className="gap-1">
			<Text variant="h2" className="font-heading text-section">
				Alle Kategorien
			</Text>
			<FlatList
				className="-mx-6"
				contentContainerClassName="gap-2 pr-6 pl-4"
				data={categories}
				keyExtractor={(category) => category.id}
				horizontal
				showsHorizontalScrollIndicator={false}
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
