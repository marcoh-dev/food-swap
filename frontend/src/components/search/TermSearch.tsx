import { SEARCH_TERM_MAX_LENGTH } from "@food-swap/shared/schemas/listing";
import { SearchIcon } from "lucide-react";

import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";

export default function TermSearch({ defaultValue = "" }: { defaultValue?: string }) {
	return (
		<InputGroup>
			<InputGroupAddon>
				<SearchIcon aria-hidden="true" />
			</InputGroupAddon>
			<InputGroupInput
				name="term"
				aria-label="Suchbegriff"
				placeholder="Wonach suchst du?"
				defaultValue={defaultValue}
				maxLength={SEARCH_TERM_MAX_LENGTH}
			/>
		</InputGroup>
	);
}
