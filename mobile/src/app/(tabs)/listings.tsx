import Carousel from "@/components/Carousel";
import { ListingsList } from "@/components/listings/ListingsList";
import { SearchField } from "@/components/search/SearchField";
import { Text } from "@/components/ui/text";

export default function Listings() {
	return (
		<ListingsList
			emptyText="Gerade gibt es keine Angebote."
			header={
				<>
					<Text variant="h1">Food Swap</Text>
					<SearchField />
					<Carousel />
					<Text variant="h2" className="mt-2 -mb-2 font-heading text-section">
						Frisch geteilt
					</Text>
				</>
			}
		/>
	);
}
