"use client";

import type { Category, Tag } from "@food-swap/shared/types";
import { ChevronDown, SlidersHorizontal, XIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useT } from "next-i18next/client";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { FieldLegend, FieldSet } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";

import TagSelect from "./TagSelect";

const ALL_CATEGORIES = "all";
type Props = {
	categories: Category[];
	tags: Tag[];
	resultCount: number;
};

export default function ListingFilters({ categories, tags, resultCount }: Props) {
	const { t } = useT();
	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const [isOpen, setIsOpen] = useState(false);

	const selectedCategory = searchParams.get("category") ?? "";
	const tagsParam = searchParams.get("tags");
	const selectedTags = tagsParam ? tagsParam.split(",") : [];

	function updateUrl(name: string, value: string) {
		const params = new URLSearchParams(searchParams.toString());

		if (value === "") {
			params.delete(name);
		} else {
			params.set(name, value);
		}

		params.delete("page");
		router.push(`${pathname}?${params.toString()}`, { scroll: false });
	}

	function handleCategoryChange(value: string) {
		if (value === ALL_CATEGORIES) {
			updateUrl("category", "");
		} else {
			updateUrl("category", value);
		}
	}

	function handleTagToggle(slugs: string[]) {
		updateUrl("tags", slugs.join(","));
	}

	function handleReset() {
		const params = new URLSearchParams(searchParams.toString());
		params.delete("category");
		params.delete("tags");
		params.delete("page");
		router.push(`${pathname}?${params.toString()}`, { scroll: false });
		setIsOpen(false);
	}

	const activeFilterCount = (selectedCategory !== "" ? 1 : 0) + selectedTags.length;
	const hasFilters = activeFilterCount > 0;

	return (
		<Popover modal open={isOpen} onOpenChange={setIsOpen}>
			{isOpen && (
				<div
					aria-hidden
					className="fixed inset-0 z-50 animate-in bg-black/10 duration-100 fade-in-0 supports-backdrop-filter:backdrop-blur-xs"
				/>
			)}
			<PopoverTrigger asChild>
				<Button
					variant="outline"
					className={isOpen ? "relative z-50" : undefined}
					aria-label={
						hasFilters
							? t("listings.filter.labelActive", { count: activeFilterCount })
							: t("listings.filter.label")
					}
				>
					<SlidersHorizontal size={16} strokeWidth={1} />
					{t("listings.filter.label")}
					{hasFilters && <span>({activeFilterCount})</span>}
					<ChevronDown
						className={`size-3 transition-transform ${isOpen ? "rotate-180" : ""}`}
						strokeWidth={1}
					/>
				</Button>
			</PopoverTrigger>
			<PopoverContent
				side="bottom"
				align="start"
				avoidCollisions={false}
				className="max-h-(--radix-popover-content-available-height) w-80 max-w-[calc(100vw-2rem)] gap-4 overflow-y-auto"
			>
				<div className="flex items-center justify-between">
					<p aria-live="polite" className="text-sm font-medium">
						{hasFilters && t("listings.filter.matches", { count: resultCount })}
					</p>
					<Button
						type="button"
						variant="ghost"
						size="icon-xs"
						aria-label={t("listings.filter.close")}
						onClick={() => setIsOpen(false)}
					>
						<XIcon />
					</Button>
				</div>
				<div className="grid gap-1.5">
					<Label htmlFor="category-filter">{t("listings.filter.category")}</Label>
					<Select
						value={selectedCategory || ALL_CATEGORIES}
						onValueChange={handleCategoryChange}
					>
						<SelectTrigger id="category-filter" className="w-full">
							<SelectValue placeholder={t("listings.filter.chooseCategory")} />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value={ALL_CATEGORIES}>
								{t("listings.filter.allCategories")}
							</SelectItem>
							{categories.map((category) => (
								<SelectItem key={category.id} value={category.slug}>
									{category.name}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
				<FieldSet>
					<FieldLegend variant="label">{t("listings.filter.tags")}</FieldLegend>
					<TagSelect
						tags={tags}
						value={selectedTags}
						onChange={handleTagToggle}
						valueKey="slug"
					/>
				</FieldSet>

				<Button
					type="button"
					variant="ghost"
					onClick={handleReset}
					disabled={!hasFilters}
					className="self-end"
				>
					{t("listings.filter.reset")}
				</Button>
			</PopoverContent>
		</Popover>
	);
}
