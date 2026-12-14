"use client";

import { SORT_LABELS } from "@food-swap/shared/sorting";
import type { SortOption } from "@food-swap/shared/types";
import { ArrowDownUp } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useT } from "next-i18next/client";

import { useSearchPlace } from "@/components/search/SearchPlaceContext";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSelectLikeMenu } from "@/hooks/useSelectLikeMenu";

export function SortingMenu({ sort, searchFormId }: { sort: SortOption; searchFormId?: string }) {
	const { t } = useT();
	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const searchPlace = useSearchPlace();
	const { open, onOpenChange, triggerProps, contentProps } = useSelectLikeMenu();

	function handleSortChange(value: string) {
		const searchForm = searchFormId ? document.getElementById(searchFormId) : null;
		if (searchForm instanceof HTMLFormElement) {
			const sortInput = searchForm.elements.namedItem("sort");
			if (sortInput instanceof HTMLInputElement) {
				sortInput.value = value;
				searchForm.requestSubmit();
				return;
			}
		}

		const params = new URLSearchParams(searchParams.toString());
		params.set("sort", value);
		params.delete("page");
		router.push(`${pathname}?${params.toString()}`);
	}

	return (
		<DropdownMenu open={open} onOpenChange={onOpenChange}>
			<div className="flex">
				<DropdownMenuTrigger asChild {...triggerProps}>
					<Button
						variant="outline"
						aria-label={t("listings.sortLabel", { sort: SORT_LABELS[sort] })}
					>
						{SORT_LABELS[sort]}
						<ArrowDownUp size={16} strokeWidth={1} aria-hidden="true" />
					</Button>
				</DropdownMenuTrigger>
			</div>
			<DropdownMenuContent className="w-auto min-w-0" {...contentProps}>
				<DropdownMenuGroup>
					<DropdownMenuRadioGroup value={sort} onValueChange={handleSortChange}>
						<DropdownMenuRadioItem value="newest">
							{SORT_LABELS.newest}
						</DropdownMenuRadioItem>
						<DropdownMenuRadioItem value="endingSoon">
							{SORT_LABELS.endingSoon}
						</DropdownMenuRadioItem>
						{searchFormId && (
							<DropdownMenuRadioItem value="nearest" disabled={!searchPlace?.place}>
								{SORT_LABELS.nearest}
							</DropdownMenuRadioItem>
						)}
					</DropdownMenuRadioGroup>
				</DropdownMenuGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
