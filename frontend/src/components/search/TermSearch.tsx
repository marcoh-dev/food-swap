import { SEARCH_TERM_MAX_LENGTH } from "@food-swap/shared/schemas/listing";
import { SearchIcon } from "lucide-react";

import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { getT } from "@/lib/i18n.server";

export default async function TermSearch({ defaultValue = "" }: { defaultValue?: string }) {
	const { t } = await getT();
	return (
		<InputGroup>
			<InputGroupAddon>
				<SearchIcon aria-hidden="true" />
			</InputGroupAddon>
			<InputGroupInput
				name="term"
				aria-label={t("listings.search.term")}
				placeholder={t("listings.search.termPlaceholder")}
				defaultValue={defaultValue}
				maxLength={SEARCH_TERM_MAX_LENGTH}
			/>
		</InputGroup>
	);
}
