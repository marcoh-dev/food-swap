"use client";

import {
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
} from "@dnd-kit/sortable";
import { movePhoto, type PhotoMove, photoMovedText } from "@food-swap/shared/photo-moves";
import { LISTING_IMAGES_MAX } from "@food-swap/shared/schemas/listing";
import { cn } from "cn";
import { PlusIcon } from "lucide-react";
import { useT } from "next-i18next/client";
import { type ChangeEvent, useId, useRef, useState } from "react";

import { FieldDescription, FieldError, FieldLegend, FieldSet } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { usePhotoSlide } from "@/hooks/usePhotoSlide";
import {
	checkChosenFiles,
	compressPhoto,
	type FormPhoto,
	newPhotoKey,
	PHOTO_TYPES,
	toDataUrl,
} from "@/lib/photos";

import { announcements, KEYBOARD_HELP, SCREEN_READER_INSTRUCTIONS } from "./photoDragTexts";
import SortablePhoto, { focusClassName } from "./SortablePhoto";

type Props = {
	photos: FormPhoto[];
	onChange: (photos: FormPhoto[]) => void;
	/** The form's submit count; an error from before the last submit no longer shows. */
	submitCount: number;
};

const slotClassName = "size-24 rounded-md border-2 border-dashed border-border";

/**
 * Up to `LISTING_IMAGES_MAX` photos in fixed slots, like in the app: the first is the cover, the next
 * free slot adds photos. New photos are compressed right away and uploaded when the form is saved.
 */
export default function PhotoField({ photos, onChange, submitCount }: Props) {
	const { t } = useT();
	const inputRef = useRef<HTMLInputElement>(null);
	// A fixed ID, so the server and the browser render the same dnd-kit IDs
	const dndId = useId();
	const [loading, setLoading] = useState(false);
	// Said by screen readers after a photo was moved with its arrows
	const [announcement, setAnnouncement] = useState("");
	const { notePositions, register } = usePhotoSlide(photos);
	// How the photo being moved was picked up; the keyboard gets its own visible instructions
	const [dragMode, setDragMode] = useState<"pointer" | "keyboard">();
	const isDragging = dragMode !== undefined;
	// Kept with the submit count it appeared at, so saving the form clears it
	const [error, setError] = useState<{ message: string; submitCount: number }>();
	const visibleError = error?.submitCount === submitCount ? error.message : undefined;

	/** Moves a photo with its arrows and says where it went. */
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
			showError(t("listings.photos.loadError", { count: chosen.files.length }));
		} finally {
			setLoading(false);
		}
	}

	return (
		<FieldSet>
			<FieldLegend variant="label">{t("listings.photos.label")}</FieldLegend>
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
											register={register(photo.key)}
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
										aria-label={t("listings.photos.add")}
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
				{t("listings.photos.hint", { max: LISTING_IMAGES_MAX })}
				{photos.length > 1 && (
					<span className="block">
						{dragMode === "keyboard" ? KEYBOARD_HELP : t("listings.photos.dragHint")}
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
