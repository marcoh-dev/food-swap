import { SORT_LABELS } from "@food-swap/shared/sorting";
import type { SortOption } from "@food-swap/shared/types";

import { SORT_OPTIONS, SortingMenuButton } from "@/components/SortingMenuButton";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Text } from "@/components/ui/text";

type Props = {
	sort: SortOption;
	onSortChange: (sort: SortOption) => void;
	compact?: boolean;
	labels?: Record<SortOption, string>;
	/** The options to choose from; "Entfernung" only in a search with a place */
	options?: SortOption[];
};

export function SortingMenu({
	sort,
	compact,
	labels = SORT_LABELS,
	options = SORT_OPTIONS,
	onSortChange,
}: Props) {
	// The radio group only knows strings; its values are the SortOptions below
	function handleSortChange(value: string) {
		onSortChange(value as SortOption);
	}
	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<SortingMenuButton sort={sort} compact={compact} labels={labels} />
			</DropdownMenuTrigger>

			<DropdownMenuContent align="end">
				<DropdownMenuRadioGroup value={sort} onValueChange={handleSortChange}>
					{options.map((option) => (
						<DropdownMenuRadioItem key={option} value={option}>
							<Text>{labels[option]}</Text>
						</DropdownMenuRadioItem>
					))}
				</DropdownMenuRadioGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
