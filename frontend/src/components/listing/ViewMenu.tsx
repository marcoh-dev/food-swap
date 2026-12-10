"use client";

import { ChevronDown, LayoutGrid, List } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useT } from "next-i18next/client";

import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSelectLikeMenu } from "@/hooks/useSelectLikeMenu";

type View = "grid" | "list";

const VIEW_ICONS: Record<View, typeof List> = {
	list: List,
	grid: LayoutGrid,
};

export default function ViewMenu({ view }: { view: View }) {
	const { t } = useT();
	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();

	function handleViewChange(value: string) {
		const params = new URLSearchParams(searchParams.toString());
		params.set("view", value);
		router.push(`${pathname}?${params.toString()}`, { scroll: false });
	}

	const CurrentIcon = VIEW_ICONS[view];
	const viewLabel = t(`listings.view.${view}`);
	const { open, onOpenChange, triggerProps, contentProps } = useSelectLikeMenu();

	return (
		<DropdownMenu open={open} onOpenChange={onOpenChange}>
			<DropdownMenuTrigger asChild {...triggerProps}>
				<Button
					variant="outline"
					aria-label={t("listings.view.choose", { view: viewLabel })}
				>
					<span className="hidden sm:inline">{viewLabel}</span>
					<CurrentIcon size={16} strokeWidth={1} />
					<ChevronDown
						className={`size-3 transition-transform ${open ? "rotate-180" : ""}`}
						strokeWidth={1}
					/>
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent className="w-auto min-w-0" {...contentProps}>
				<DropdownMenuRadioGroup value={view} onValueChange={handleViewChange}>
					{(Object.keys(VIEW_ICONS) as View[]).map((option) => {
						const Icon = VIEW_ICONS[option];
						return (
							<DropdownMenuRadioItem key={option} value={option}>
								<Icon strokeWidth={1} />
								{t(`listings.view.${option}`)}
							</DropdownMenuRadioItem>
						);
					})}
				</DropdownMenuRadioGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
