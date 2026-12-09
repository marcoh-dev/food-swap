"use client";

import { LISTING_IMAGES_MAX } from "@food-swap/shared/schemas/listing";
import { cn } from "cn";
import { PlusIcon, XIcon } from "lucide-react";
import Image from "next/image";
import { type ChangeEvent, useRef, useState } from "react";

import { FieldDescription, FieldError, FieldLegend, FieldSet } from "@/components/ui/field";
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
 * Up to `LISTING_IMAGES_MAX` photos in fixed slots, like in the app: the first is the cover, the next
 * free slot adds photos. New photos are compressed right away and uploaded when the form is saved.
 */
export default function PhotoField({ photos, onChange, submitCount }: Props) {
	const inputRef = useRef<HTMLInputElement>(null);
	const [loading, setLoading] = useState(false);
	// Kept with the submit count it appeared at, so saving the form clears it
	const [error, setError] = useState<{ message: string; submitCount: number }>();
	const visibleError = error?.submitCount === submitCount ? error.message : undefined;

	function showError(message: string | undefined) {
		setError(message ? { message, submitCount } : undefined);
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
			<div className="flex gap-3">
				{Array.from({ length: LISTING_IMAGES_MAX }, (_, i) => {
					const photo = photos[i];
					if (photo) {
						return (
							<div
								key={photo.key}
								className="relative size-24 overflow-hidden rounded-md"
							>
								<Image
									src={photo.url}
									alt={`Foto ${i + 1} von ${photos.length}${i === 0 ? ", Titelbild" : ""}`}
									fill
									sizes="96px"
									// New photos are data URLs, already small
									unoptimized={!photo.imageId}
									className="object-cover"
								/>
								{i === 0 && (
									<span
										aria-hidden="true"
										className="absolute inset-x-0 bottom-0 bg-overlay py-0.5 text-center text-xs text-overlay-foreground"
									>
										Titelbild
									</span>
								)}
								<button
									type="button"
									onClick={() => {
										onChange(photos.filter((other) => other !== photo));
										showError(undefined);
									}}
									aria-label={`Foto ${i + 1} entfernen`}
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
			</FieldDescription>
			<FieldError errors={[visibleError ? { message: visibleError } : undefined]} />
		</FieldSet>
	);
}
