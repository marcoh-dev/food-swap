import { statusOrder, statusTransitions } from "@food-swap/shared/listing-status";
import type { ListingStatus } from "@food-swap/shared/types";
import { useTranslation } from "react-i18next";

import { ListingStatusMenuButton } from "@/components/listings/ListingStatusMenuButton";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Text } from "@/components/ui/text";

type Props = {
	status: ListingStatus;
	onStatusChange: (status: ListingStatus) => void;
	onDelete: () => void;
	/** E.g. while a status change is running */
	disabled?: boolean;
};

/** Android: a dropdown with the statuses and "Löschen", opened by the status button. */
export function ListingStatusMenu({ status, onStatusChange, onDelete, disabled }: Props) {
	const { t } = useTranslation();

	// "Ausstehend" can't be changed, so the menu doesn't open
	if (status === "pending" || disabled) {
		return <ListingStatusMenuButton status={status} disabled />;
	}

	const allowedTargets = statusTransitions[status] ?? [];
	// The radio group only knows strings; its values are the statuses below. It also reports a
	// tap on the selected option, which isn't a change
	function handleValueChange(value: string) {
		if (value !== status) onStatusChange(value as ListingStatus);
	}

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<ListingStatusMenuButton status={status} />
			</DropdownMenuTrigger>

			<DropdownMenuContent align="end">
				<DropdownMenuRadioGroup value={status} onValueChange={handleValueChange}>
					{statusOrder
						.filter((option) => option !== "pending")
						.map((option) => (
							<DropdownMenuRadioItem
								key={option}
								value={option}
								disabled={option !== status && !allowedTargets.includes(option)}
							>
								<Text>{t(`listings.status.${option}`)}</Text>
							</DropdownMenuRadioItem>
						))}
				</DropdownMenuRadioGroup>
				<DropdownMenuSeparator />
				<DropdownMenuItem variant="destructive" onPress={onDelete}>
					<Text>{t("listings.owner.delete")}</Text>
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
