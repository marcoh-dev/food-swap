"use client";

import {
	type Announcements,
	closestCenter,
	DndContext,
	type DragEndEvent,
	type DragStartEvent,
	KeyboardSensor,
	MouseSensor,
	TouchSensor,
	type UniqueIdentifier,
	useSensor,
	useSensors,
} from "@dnd-kit/core";
import {
	arrayMove,
	horizontalListSortingStrategy,
	SortableContext,
	sortableKeyboardCoordinates,
	useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
	movePhoto,
	type PhotoMove,
	photoMovedText,
	photoMovesFor,
} from "@food-swap/shared/photo-moves";
import { LISTING_IMAGES_MAX } from "@food-swap/shared/schemas/listing";
import { cn } from "cn";
import { ArrowLeftIcon, ArrowRightIcon, EllipsisIcon, PlusIcon, XIcon } from "lucide-react";
import Image from "next/image";
import { type ChangeEvent, Fragment, useId, useLayoutEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { FieldDescription, FieldError, FieldLegend, FieldSet } from "@/components/ui/field";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import {
	checkChosenFiles,
	compressPhoto,
	type FormPhoto,
	newPhotoKey,
	PHOTO_TYPES,
	toDataUrl,
} from "@/lib/photos";

type Props = {
	photos: FormPhoto[];
	onChange: (photos: FormPhoto[]) => void;
	/** The form's submit count; an error from before the last submit no longer shows. */
	submitCount: number;
};

const slotClassName = "size-24 rounded-md border-2 border-dashed border-border";
const focusClassName = "outline-none focus-visible:ring-2 focus-visible:ring-ring";

/**
 * The arrows in a photo's popover; with 3 slots, forward twice reaches the cover, so the web leaves
 * out the app's "Als Titelbild verwenden".
 */
const ARROW_MOVES = [
	{ move: "forward", label: "nach vorne verschieben", Icon: ArrowLeftIcon },
	{ move: "backward", label: "nach hinten verschieben", Icon: ArrowRightIcon },
] as const;

const SCREEN_READER_INSTRUCTIONS = {
	draggable:
		"Drücke die Leertaste, um das Foto aufzunehmen. Verschiebe es mit den Pfeiltasten und lege es mit der Leertaste ab. Escape bricht das Verschieben ab.",
};

/** German texts for what dnd-kit announces while a photo moves; `place` gives a photo's number. */
function announcements(place: (id: UniqueIdentifier) => number): Announcements {
	return {
		onDragStart: ({ active }) => `Foto ${place(active.id)} aufgenommen.`,
		onDragOver: ({ active, over }) =>
			over ? `Foto ${place(active.id)} ist über Platz ${place(over.id)}.` : undefined,
		onDragEnd: ({ active, over }) =>
			over
				? `${photoMovedText(place(active.id) - 1, place(over.id) - 1)}.`
				: `Foto ${place(active.id)} abgelegt.`,
		onDragCancel: ({ active }) =>
			`Verschieben abgebrochen, Foto ${place(active.id)} bleibt an seinem Platz.`,
	};
}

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
function SortablePhoto({
	photo,
	index,
	count,
	keyboard,
	onRemove,
	onMove,
	register,
}: SortablePhotoProps) {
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
		attributes: { roleDescription: "verschiebbares Foto" },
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
				// Shows that the photo is picked up, also when moved with the keyboard; an outline, since
				// iOS Safari drew a ring in the text colour instead of --ring
				// Always above the dashed slot boxes, also when it slides over another slot; when picked up,
				// above the other photos too, with an outline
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
					alt={`Foto ${index + 1} von ${count}${index === 0 ? ", Titelbild" : ""}`}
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
						Titelbild
					</span>
				)}
			</div>
			{/* Moving without dragging, e.g. with a screen reader on a phone or without a steady hand */}
			{count > 1 && (
				<Popover open={movesOpen} onOpenChange={setMovesOpen}>
					<PopoverTrigger
						aria-label={`Foto ${index + 1} verschieben`}
						className={cn(
							"absolute top-1 left-1 rounded-full bg-overlay p-1 text-overlay-foreground",
							focusClassName,
						)}
					>
						<EllipsisIcon className="size-3.5" aria-hidden="true" />
					</PopoverTrigger>
					<PopoverContent align="start" className="w-auto flex-row gap-1 p-1">
						{ARROW_MOVES.filter(({ move }) => moves.includes(move)).map(
							({ move, label, Icon }, i) => (
								<Fragment key={move}>
									{i > 0 && <Separator orientation="vertical" className="my-1" />}
									<Button
										type="button"
										variant="ghost"
										size="icon-sm"
										aria-label={`Foto ${index + 1} ${label}`}
										title={`Foto ${index + 1} ${label}`}
										onClick={() => {
											onMove(move);
											// Closing gives the focus back to the photo's "⋯"
											setMovesOpen(false);
										}}
									>
										<Icon aria-hidden="true" />
									</Button>
								</Fragment>
							),
						)}
					</PopoverContent>
				</Popover>
			)}
			<button
				type="button"
				onClick={onRemove}
				aria-label={`Foto ${index + 1} entfernen`}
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

/**
 * Up to `LISTING_IMAGES_MAX` photos in fixed slots, like in the app: the first is the cover, the next
 * free slot adds photos. New photos are compressed right away and uploaded when the form is saved.
 */
export default function PhotoField({ photos, onChange, submitCount }: Props) {
	const inputRef = useRef<HTMLInputElement>(null);
	// A fixed ID, so the server and the browser render the same dnd-kit IDs
	const dndId = useId();
	const [loading, setLoading] = useState(false);
	// Said by screen readers after a photo was moved with its arrows
	const [announcement, setAnnouncement] = useState("");
	// The photos' elements, and where they were before a move with the arrows or a removal
	const nodes = useRef(new Map<string, HTMLElement>());
	const positionsBefore = useRef<{ lefts: Map<string, number>; movedKey?: string }>(undefined);

	/**
	 * Notes where each photo is, so they can slide from there once the new order is drawn; the moved
	 * photo slides above the others.
	 */
	function notePositions(movedKey?: string) {
		const lefts = new Map(
			[...nodes.current].map(([key, node]) => [key, node.getBoundingClientRect().left]),
		);
		positionsBefore.current = { lefts, movedKey };
	}

	// Slides the photos from their old places to the new ones, like dragging does; dnd-kit only
	// animates its own drags
	useLayoutEffect(() => {
		const before = positionsBefore.current;
		positionsBefore.current = undefined;
		if (!before) return;
		for (const [key, node] of nodes.current) {
			const left = before.lefts.get(key);
			if (left === undefined) continue;
			const offset = left - node.getBoundingClientRect().left;
			if (offset === 0) continue;
			// Not in jsdom, which has no animations
			const zIndex = key === before.movedKey ? 10 : 1;
			node.animate?.(
				[
					{ transform: `translateX(${offset}px)`, zIndex },
					{ transform: "translateX(0)", zIndex },
				],
				{ duration: 200, easing: "ease" },
			);
		}
	}, [photos]);
	// How the photo being moved was picked up; the keyboard gets its own visible instructions
	const [dragMode, setDragMode] = useState<"pointer" | "keyboard">();
	const isDragging = dragMode !== undefined;
	// Kept with the submit count it appeared at, so saving the form clears it
	const [error, setError] = useState<{ message: string; submitCount: number }>();
	const visibleError = error?.submitCount === submitCount ? error.message : undefined;

	/** Moves a photo from its menu and says where it went. */
	function movePhotoTo(from: number, move: PhotoMove) {
		notePositions(photos[from]?.key);
		const moved = movePhoto(photos, from, move);
		onChange(moved.photos);
		setAnnouncement(photoMovedText(from, moved.to));
	}

	function showError(message: string | undefined) {
		setError(message ? { message, submitCount } : undefined);
	}

	// Mouse after a few pixels, touch after holding, so a swipe still scrolls the page
	const sensors = useSensors(
		useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
		useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } }),
		useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
	);

	function place(id: UniqueIdentifier) {
		return photos.findIndex((photo) => photo.key === id) + 1;
	}

	function handleDragStart({ activatorEvent }: DragStartEvent) {
		setDragMode(activatorEvent instanceof KeyboardEvent ? "keyboard" : "pointer");
	}

	function handleDragEnd({ active, over }: DragEndEvent) {
		setDragMode(undefined);
		if (!over || active.id === over.id) return;
		onChange(arrayMove(photos, place(active.id) - 1, place(over.id) - 1));
	}

	async function addPhotos(event: ChangeEvent<HTMLInputElement>) {
		const chosen = checkChosenFiles(
			[...(event.target.files ?? [])],
			LISTING_IMAGES_MAX - photos.length,
		);
		// Lets the same file be chosen again
		event.target.value = "";
		showError(chosen.error);
		if (!chosen.files.length) return;

		setLoading(true);
		try {
			const added = await Promise.all(
				chosen.files.map(async (file) => {
					const compressed = await compressPhoto(file);
					return {
						key: newPhotoKey(),
						url: await toDataUrl(compressed),
						file: compressed,
					};
				}),
			);
			onChange([...photos, ...added]);
		} catch {
			showError("Die Fotos konnten nicht geladen werden.");
		} finally {
			setLoading(false);
		}
	}

	return (
		<FieldSet>
			<FieldLegend variant="label">Fotos</FieldLegend>
			<DndContext
				id={dndId}
				sensors={sensors}
				collisionDetection={closestCenter}
				accessibility={{
					announcements: announcements(place),
					screenReaderInstructions: SCREEN_READER_INSTRUCTIONS,
				}}
				onDragStart={handleDragStart}
				onDragEnd={handleDragEnd}
				onDragCancel={() => setDragMode(undefined)}
			>
				<SortableContext
					items={photos.map((photo) => photo.key)}
					strategy={horizontalListSortingStrategy}
				>
					<div className="flex gap-3">
						{Array.from({ length: LISTING_IMAGES_MAX }, (_, i) => {
							const photo = photos[i];
							if (photo) {
								return (
									// The slot stays in place; while dragging, its outline shows where photos can go
									<div key={photo.key} className="relative size-24">
										{isDragging && (
											<div
												aria-hidden="true"
												className={cn(slotClassName, "absolute inset-0")}
											/>
										)}
										<SortablePhoto
											photo={photo}
											index={i}
											count={photos.length}
											keyboard={dragMode === "keyboard"}
											onRemove={() => {
												notePositions();
												onChange(photos.filter((other) => other !== photo));
												showError(undefined);
											}}
											onMove={(move) => movePhotoTo(i, move)}
											register={(node) => {
												if (node) nodes.current.set(photo.key, node);
												else nodes.current.delete(photo.key);
											}}
										/>
									</div>
								);
							}

							// Only the next free slot adds photos, so there are no gaps
							if (i === photos.length) {
								return (
									<button
										key="add"
										type="button"
										onClick={() => inputRef.current?.click()}
										disabled={loading}
										aria-busy={loading}
										aria-label="Foto hinzufügen"
										aria-describedby="photos-description"
										className={cn(
											slotClassName,
											focusClassName,
											"flex items-center justify-center text-muted-foreground hover:bg-muted disabled:hover:bg-transparent",
										)}
									>
										{loading ? (
											<Spinner className="size-6" />
										) : (
											<PlusIcon className="size-6" aria-hidden="true" />
										)}
									</button>
								);
							}

							return <div key={i} aria-hidden="true" className={slotClassName} />;
						})}
					</div>
				</SortableContext>
			</DndContext>
			{/* No capture attribute, so phones offer both the camera and the gallery */}
			<input
				ref={inputRef}
				type="file"
				accept={PHOTO_TYPES.join(",")}
				multiple
				hidden
				onChange={(event) => void addPhotos(event)}
			/>
			<FieldDescription id="photos-description">
				Bis zu {LISTING_IMAGES_MAX} Fotos, das erste ist das Titelbild.
				{photos.length > 1 && (
					<span className="block">
						{dragMode === "keyboard"
							? "Mit den Pfeiltasten verschieben, Leertaste legt ab, Escape bricht ab."
							: "Ziehe ein Foto, um es zu verschieben."}
					</span>
				)}
			</FieldDescription>
			<FieldError errors={[visibleError ? { message: visibleError } : undefined]} />
			<p aria-live="polite" className="sr-only">
				{announcement}
			</p>
		</FieldSet>
	);
}
