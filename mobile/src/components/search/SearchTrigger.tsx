import { Link } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";
import { Pressable } from "react-native";

import { Text } from "@/components/ui/text";
import { useThemeColor } from "@/hooks/useThemeColor";

type Props = {
	/** The current search, passed on to the form */
	term?: string;
	/** The current place's slug, passed on to the form */
	place?: string;
	/** The current radius around the place in km, passed on to the form */
	radius?: number;
	/** The current category's slug, passed on to the form */
	category?: string;
	/** The field's text, e.g. "Suche anpassen" on the results */
	placeholder?: string;
};

/** Looks like the search input, but opens the search form; no keyboard on the page itself. */
export function SearchTrigger({ term, place, radius, category, placeholder }: Props) {
	const { t } = useTranslation();
	const label = placeholder ?? t("listings.search.termPlaceholder");
	const mutedForeground = useThemeColor("--muted-foreground");

	return (
		<Link
			href={{
				pathname: "/search",
				params: {
					...(term && { term }),
					...(place && { place }),
					...(place && radius && { radius }),
					...(category && { category }),
				},
			}}
			asChild
		>
			<Pressable
				accessibilityRole="button"
				accessibilityLabel={label}
				accessibilityHint={t("listings.search.openHint")}
				// The input's look (components/ui/input.tsx)
				className="h-10 flex-row items-center gap-2 rounded-md border border-input bg-background px-3 shadow-sm shadow-black/5 active:opacity-70 dark:bg-input/30"
			>
				<SymbolView
					name={{ ios: "magnifyingglass", android: "search" }}
					size={16}
					tintColor={mutedForeground}
				/>
				{/* Muted like a placeholder: the field itself stays empty, the search is below it */}
				<Text
					numberOfLines={1}
					className="flex-1 text-base leading-5 text-muted-foreground"
				>
					{label}
				</Text>
			</Pressable>
		</Link>
	);
}
