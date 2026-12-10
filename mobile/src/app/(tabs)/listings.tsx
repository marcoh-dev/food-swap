import { Image } from "expo-image";
import { View } from "react-native";

import Carousel from "@/components/Carousel";
import { CategoryRow } from "@/components/categories/CategoryRow";
import { ListingsList } from "@/components/listings/ListingsList";
import { ListingsMap } from "@/components/listings/ListingsMap";
import { SearchTrigger } from "@/components/search/SearchTrigger";
import { Text } from "@/components/ui/text";

export default function Listings() {
	return (
		<ListingsList
			emptyText="Gerade gibt es keine Angebote."
			header={
				<>
					<View className="flex-row items-center gap-5">
						{/* Like on the web: the tomato before the name; decorative, the heading names the app */}
						<Image
							source={require("@/assets/images/logo.svg")}
							contentFit="contain"
							style={{ width: 50, height: 44 }}
							accessible={false}
						/>
						<Text variant="h1">FoodSwap</Text>
					</View>
					<SearchTrigger />
					<CategoryRow />
					<Carousel />
					<Text variant="h2" className="mt-2 -mb-2 font-heading text-section">
						In deiner Nähe
					</Text>
					<ListingsMap />
					<Text variant="h2" className="mt-2 -mb-2 font-heading text-section">
						Frisch geteilt
					</Text>
				</>
			}
		/>
	);
}
