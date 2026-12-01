import { formatPlace } from "@food-swap/shared/places";
import { Link } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Pressable } from "react-native";

import { Text } from "@/components/ui/text";
import { usePlace } from "@/hooks/usePlace";
import { useThemeColor } from "@/hooks/useThemeColor";
import { cn } from "@/lib/utils";

type Props = {
	/** The current search, shown instead of the placeholder and passed on to the form */
	term?: string;
	/** The current place's slug, passed on to the form */
	place?: string;
};

/** Looks like the search input, but opens the search form; no keyboard on the page itself. */
export function SearchField({ term, place }: Props) {
	const mutedForeground = useThemeColor("--muted-foreground");
	const { data: searchedPlace } = usePlace(place);
	// The term and the place, e.g. "Tomate · 20095 Hamburg"; only the term while the place loads
	const search = [term, searchedPlace && formatPlace(searchedPlace)].filter(Boolean).join(" · ");

	return (
		<Link
			href={{
				pathname: "/search",
				params: { ...(term && { term }), ...(place && { place }) },
			}}
			asChild
		>
			<Pressable
				accessibilityRole="button"
				accessibilityLabel={search ? `Suche: ${search}` : "Wonach suchst du?"}
				accessibilityHint="Öffnet die Suche"
				// The input's look (components/ui/input.tsx)
				className="h-10 flex-row items-center gap-2 rounded-md border border-input bg-background px-3 shadow-sm shadow-black/5 active:opacity-70 dark:bg-input/30"
			>
				<SymbolView
					name={{ ios: "magnifyingglass", android: "search" }}
					size={16}
					tintColor={mutedForeground}
				/>
				<Text
					numberOfLines={1}
					className={cn(
						"flex-1 text-base leading-5",
						search ? "text-foreground" : "text-muted-foreground",
					)}
				>
					{search || "Wonach suchst du?"}
				</Text>
			</Pressable>
		</Link>
	);
}
