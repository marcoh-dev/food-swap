"use client";

import { statusOrder, statusTransitions } from "@food-swap/shared/listing-status";
import type { ListingStatus } from "@food-swap/shared/types";
import { ChevronDownIcon, Trash2Icon } from "lucide-react";
import { useT } from "next-i18next/client";

import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSelectLikeMenu } from "@/hooks/useSelectLikeMenu";

type Props = {
	status: ListingStatus;
	onStatusChange: (targetStatus: ListingStatus) => void;
	onDeleteClick: () => void;
};

export default function ListingStatusMenu({ status, onStatusChange, onDeleteClick }: Props) {
	const { t } = useT();
	const allowedTargets = statusTransitions[status] ?? [];

	const visibleStatuses =
		status === "pending"
			? statusOrder.filter((option) => option === "pending")
			: statusOrder.filter((option) => option !== "pending");

	const { open, onOpenChange, triggerProps, contentProps } = useSelectLikeMenu();

	return (
		<DropdownMenu open={open} onOpenChange={onOpenChange}>
			<DropdownMenuTrigger asChild {...triggerProps}>
				<Button
					variant="outline"
					disabled={status === "pending"}
					aria-label={t("listings.owner.statusLabel", {
						status: t(`listings.status.${status}`),
					})}
				>
					{t(`listings.status.${status}`)}
					<ChevronDownIcon aria-hidden="true" />
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" {...contentProps}>
				<DropdownMenuRadioGroup
					value={status}
					onValueChange={(value) => onStatusChange(value as ListingStatus)}
				>
					{visibleStatuses.map((option) => (
						<DropdownMenuRadioItem
							key={option}
							value={option}
							disabled={option !== status && !allowedTargets.includes(option)}
						>
							{t(`listings.status.${option}`)}
						</DropdownMenuRadioItem>
					))}
				</DropdownMenuRadioGroup>
				<DropdownMenuSeparator />
				<DropdownMenuItem variant="destructive" onClick={onDeleteClick}>
					<Trash2Icon aria-hidden="true" />
					{t("listings.owner.delete")}
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
