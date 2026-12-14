"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { type PhotoMove, photoMovesFor } from "@food-swap/shared/photo-moves";
import { cn } from "cn";
import { ArrowLeftIcon, ArrowRightIcon, EllipsisIcon, type LucideIcon, XIcon } from "lucide-react";
import Image from "next/image";
import { useT } from "next-i18next/client";
import { Fragment, useState } from "react";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import type { FormPhoto } from "@/lib/photos";

export const focusClassName = "outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** The arrow and its label for each move in a photo's popover. */
const ARROWS = {
	forward: { label: "listings.photos.moveForward", Icon: ArrowLeftIcon },
	backward: { label: "listings.photos.moveBackward", Icon: ArrowRightIcon },
} as const satisfies Record<PhotoMove, { label: string; Icon: LucideIcon }>;

type SortablePhotoProps = {
	photo: FormPhoto;
	index: number;
	count: number;
	/** Whether photos are moved with the keyboard; the picked-up photo is then marked red. */
	keyboard: boolean;
	onRemove: () => void;
	onMove: (move: PhotoMove) => void;
	/** Gets the photo's element, so the field can slide it after a move without dragging. */
	register: (node: HTMLElement | null) => void;
};

/** A photo that can be dragged to another slot once there are two; its X removes it. */
export default function SortablePhoto({
	photo,
	index,
	count,
	keyboard,
	onRemove,
	onMove,
	register,
}: SortablePhotoProps) {
	const { t } = useT();
	const {
		attributes,
		listeners,
		setNodeRef,
		setActivatorNodeRef,
		transform,
		transition,
		isDragging,
		isSorting,
		newIndex,
	} = useSortable({
		id: photo.key,
		disabled: count < 2,
		attributes: { roleDescription: t("listings.photos.roleDescription") },
	});
	const [movesOpen, setMovesOpen] = useState(false);
	const moves = photoMovesFor(index, count);

	return (
		<div
			ref={(node) => {
				setNodeRef(node);
				register(node);
			}}
			style={{ transform: CSS.Translate.toString(transform), transition }}
			className={cn(
				"relative size-24 rounded-md",
				// Always above the dashed slot boxes, also when it slides over another slot; when picked up,
				// above the other photos too, with an outline (not a ring: iOS Safari drew rings in the text
				// colour)
				isDragging ? "z-10 shadow-lg outline-2" : "z-1",
				// Red like the selected thumbnail in the gallery, so picked up looks different from focused
				isDragging && (keyboard ? "outline-primary" : "outline-ring"),
			)}
		>
			{/* The photo itself is the drag handle, so the X stays a separate button */}
			<div
				ref={setActivatorNodeRef}
				{...(count > 1 && { ...attributes, ...listeners })}
				// Rounded and clipped here, not on the slot, so its focus ring isn't cut off
				className={cn(
					"relative size-full touch-manipulation overflow-hidden rounded-md select-none [-webkit-touch-callout:none]",
					// While picked up, its outline replaces the focus ring
					count > 1 &&
						cn(
							"cursor-grab active:cursor-grabbing",
							isDragging ? "outline-none" : focusClassName,
						),
				)}
			>
				<Image
					src={photo.url}
					alt={t(index === 0 ? "listings.photos.slotCover" : "listings.photos.slot", {
						index: index + 1,
						count,
					})}
					fill
					sizes="96px"
					// New photos are data URLs, already small
					unoptimized={!photo.imageId}
					// The browser's own image dragging would get in the way of moving the photo
					draggable={false}
					className="object-cover"
				/>
				{/* While photos are moved, on the photo that would be first if dropped now */}
				{(isSorting ? newIndex : index) === 0 && (
					<span
						aria-hidden="true"
						className="absolute inset-x-0 bottom-0 bg-overlay py-0.5 text-center text-xs text-overlay-foreground"
					>
						{t("listings.photos.cover")}
					</span>
				)}
			</div>
			{/* Moving without dragging, e.g. with a screen reader on a phone or without a steady hand */}
			{count > 1 && (
				<Popover open={movesOpen} onOpenChange={setMovesOpen}>
					<PopoverTrigger
						aria-label={t("listings.photos.move", { index: index + 1 })}
						className={cn(
							"absolute top-1 left-1 rounded-full bg-overlay p-1 text-overlay-foreground",
							focusClassName,
						)}
					>
						<EllipsisIcon className="size-3.5" aria-hidden="true" />
					</PopoverTrigger>
					<PopoverContent align="start" className="w-auto flex-row gap-1 p-1">
						{moves.map((move, i) => {
							const { label, Icon } = ARROWS[move];
							return (
								<Fragment key={move}>
									{i > 0 && <Separator orientation="vertical" className="my-1" />}
									<Button
										type="button"
										variant="ghost"
										size="icon-sm"
										aria-label={t(label, { index: index + 1 })}
										title={t(label, { index: index + 1 })}
										onClick={() => {
											onMove(move);
											// Closing gives the focus back to the photo's "⋯"
											setMovesOpen(false);
										}}
									>
										<Icon aria-hidden="true" />
									</Button>
								</Fragment>
							);
						})}
					</PopoverContent>
				</Popover>
			)}
			<button
				type="button"
				onClick={onRemove}
				aria-label={t("listings.photos.remove", { index: index + 1 })}
				className={cn(
					"absolute top-1 right-1 rounded-full bg-overlay p-1 text-overlay-foreground",
					focusClassName,
				)}
			>
				<XIcon className="size-3.5" aria-hidden="true" />
			</button>
		</div>
	);
}
