import { i18n } from "@food-swap/shared/i18n";
import {
	movePhoto,
	PHOTO_MOVES,
	type PhotoMove,
	photoMovedText,
	photoMovesFor,
} from "@food-swap/shared/photo-moves";
import { LISTING_IMAGES_MAX } from "@food-swap/shared/schemas/listing";
import { Image } from "expo-image";
import {
	launchCameraAsync,
	launchImageLibraryAsync,
	requestCameraPermissionsAsync,
} from "expo-image-picker";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
	type AccessibilityActionInfo,
	AccessibilityInfo,
	ActivityIndicator,
	Alert,
	Linking,
	Pressable,
	View,
} from "react-native";
import Sortable from "react-native-sortables";

import { FormField } from "@/components/FormField";
import { PhotoMovesMenu } from "@/components/listings/PhotoMovesMenu";
import { PhotoSourceSheet } from "@/components/listings/PhotoSourceSheet";
import { Text } from "@/components/ui/text";
import { useThemeColor } from "@/hooks/useThemeColor";
import {
	compressPhoto,
	deletePhoto,
	discardPhoto,
	type FormPhoto,
	type PhotoSource,
} from "@/lib/photos";
import { cn } from "@/lib/utils";

type Props = {
	/** The photos in order; the first is the cover. */
	photos: FormPhoto[];
	onChange: (photos: FormPhoto[]) => void;
	/** The form's submit count; an error from before the last submit no longer shows. */
	submitCount: number;
};

// The slots' size-24 and gap-3, which the sortable grid needs as numbers
const SLOT_SIZE = 96;
const SLOT_GAP = 12;

/** What a screen reader offers on a photo instead of dragging it. */
function movesFor(index: number, count: number): AccessibilityActionInfo[] {
	return photoMovesFor(index, count).map((name) => ({ name, label: PHOTO_MOVES[name] }));
}

/** The X on a photo. */
function RemovePhotoButton({ label, onPress }: { label: string; onPress: () => void }) {
	const overlayForeground = useThemeColor("--overlay-foreground");

	return (
		<Pressable
			onPress={onPress}
			className="absolute top-1 right-1 rounded-full bg-overlay p-1"
			accessibilityRole="button"
			accessibilityLabel={label}
			hitSlop={8}
		>
			<SymbolView
				name={{ ios: "xmark", android: "close" }}
				tintColor={overlayForeground}
				size={14}
			/>
		</Pressable>
	);
}

/** Opens the camera, or explains how to allow it when access is denied. */
async function launchCamera() {
	const { granted } = await requestCameraPermissionsAsync();
	if (granted) return launchCameraAsync({ mediaTypes: ["images"] });

	Alert.alert(
		i18n.t("listings.photos.cameraDenied.title"),
		i18n.t("listings.photos.cameraDenied.message"),
		[
			{ text: i18n.t("common.cancel"), style: "cancel" },
			{ text: i18n.t("common.openSettings"), onPress: () => void Linking.openSettings() },
		],
	);
}

/**
 * A listing's photos in slots: the photos, then empty slots. Photos are reordered by dragging, with
 * the "⋯" menu on each photo, or with screen reader actions. The next free slot opens a sheet to
 * choose from the gallery or take a photo; new photos are compressed right away.
 */
export function PhotoField({ photos, onChange, submitCount }: Props) {
	const { t } = useTranslation();
	const [loading, setLoading] = useState(false);
	// Kept with the submit count it appeared at, so saving the form clears it
	const [error, setError] = useState<{ message: string; submitCount: number }>();
	const visibleError = error?.submitCount === submitCount ? error.message : undefined;
	const [isDragging, setIsDragging] = useState(false);
	// While dragging, the photo that would be first if dropped now, so the "Titelbild" bar follows it
	const [draggedCoverUri, setDraggedCoverUri] = useState<string>();
	const coverUri = draggedCoverUri ?? photos[0]?.uri;
	const mutedForeground = useThemeColor("--muted-foreground");
	const spaceLeft = LISTING_IMAGES_MAX - photos.length;

	/** Moves a photo without dragging and says where it went. */
	function move(from: number, move: PhotoMove) {
		const moved = movePhoto(photos, from, move);
		onChange(moved.photos);
		AccessibilityInfo.announceForAccessibility(photoMovedText(from, moved.to));
	}

	function showError(message: string | undefined) {
		setError(message ? { message, submitCount } : undefined);
	}

	async function addPhotos(source: PhotoSource) {
		showError(undefined);
		setLoading(true);
		try {
			const result =
				source === "camera"
					? await launchCamera()
					: // The system photo picker needs no permission
						await launchImageLibraryAsync({
							mediaTypes: ["images"],
							allowsMultipleSelection: true,
							selectionLimit: spaceLeft,
							orderedSelection: true,
						});
			if (!result || result.canceled) return;

			// Older Android versions ignore the limit
			if (result.assets.length > spaceLeft) {
				showError(t("listings.photos.tooMany", { max: LISTING_IMAGES_MAX }));
			}
			const picked = result.assets.slice(0, spaceLeft);
			const compressed = await Promise.all(picked.map((asset) => compressPhoto(asset.uri)));
			// The picker's and camera's originals (several MB each) aren't needed anymore
			result.assets.forEach((asset) => deletePhoto(asset.uri));
			onChange([...photos, ...compressed.map((photo) => ({ uri: photo.uri }))]);
		} catch {
			// The camera gives one photo, the gallery at most the free slots
			showError(
				t("listings.photos.loadError", { count: source === "camera" ? 1 : spaceLeft }),
			);
		} finally {
			setLoading(false);
		}
	}

	return (
		<FormField
			label={t("listings.photos.label")}
			description={
				t("listings.photos.hint", { max: LISTING_IMAGES_MAX }) +
				(photos.length > 1 ? `\n${t("listings.photos.holdHint")}` : "")
			}
			error={visibleError}
		>
			{/* The 3 slots stay in place; the photos lie above them, so nothing jumps while they move */}
			<View>
				<View className="flex-row gap-3">
					{Array.from({ length: LISTING_IMAGES_MAX }, (_, i) =>
						i < photos.length ? (
							// Under a photo; while dragging, it shows where the photos can go
							<View
								key={i}
								className={cn(
									"size-24 rounded-md",
									isDragging && "border-2 border-dashed border-border",
								)}
							/>
						) : // Only the next free slot adds photos, so there are no gaps
						i === photos.length ? (
							<PhotoSourceSheet
								key="add"
								onSelect={(source) => void addPhotos(source)}
							>
								{(open) => (
									<Pressable
										onPress={open}
										disabled={loading}
										className="size-24 items-center justify-center rounded-md border-2 border-dashed border-border"
										accessibilityRole="button"
										accessibilityLabel={t("listings.photos.add")}
										accessibilityState={{ busy: loading }}
									>
										{loading ? (
											<ActivityIndicator color={mutedForeground} />
										) : (
											<SymbolView
												name={{ ios: "plus", android: "add" }}
												tintColor={mutedForeground}
												size={24}
											/>
										)}
									</Pressable>
								)}
							</PhotoSourceSheet>
						) : (
							<View
								key={i}
								className="size-24 rounded-md border-2 border-dashed border-border"
							/>
						),
					)}
				</View>
				{photos.length > 0 && (
					<View className="absolute top-0 left-0">
						{/* Hold a photo, then drag it; the others move aside */}
						<Sortable.Grid
							data={photos}
							keyExtractor={(photo) => photo.uri}
							rows={1}
							rowHeight={SLOT_SIZE}
							columnGap={SLOT_GAP}
							// Moving needs a second photo
							sortEnabled={photos.length > 1}
							onDragStart={() => setIsDragging(true)}
							onOrderChange={({ indexToKey }) => setDraggedCoverUri(indexToKey[0])}
							onDragEnd={({ data }) => {
								setIsDragging(false);
								setDraggedCoverUri(undefined);
								onChange(data);
							}}
							renderItem={({ item: photo, index }) => (
								<View className="size-24 overflow-hidden rounded-md">
									<View
										className="flex-1"
										accessible
										accessibilityRole="image"
										accessibilityLabel={t(
											index === 0
												? "listings.photos.slotCover"
												: "listings.photos.slot",
											{ index: index + 1, count: photos.length },
										)}
										accessibilityActions={movesFor(index, photos.length)}
										onAccessibilityAction={(event) =>
											move(index, event.nativeEvent.actionName as PhotoMove)
										}
									>
										<Image
											source={{ uri: photo.uri }}
											style={{ flex: 1 }}
											contentFit="cover"
										/>
										{photo.uri === coverUri && (
											<View className="absolute inset-x-0 bottom-0 bg-overlay py-0.5">
												<Text className="text-center text-xs text-overlay-foreground">
													{t("listings.photos.cover")}
												</Text>
											</View>
										)}
									</View>
									<RemovePhotoButton
										label={t("listings.photos.remove", { index: index + 1 })}
										onPress={() => {
											discardPhoto(photo);
											onChange(photos.filter((other) => other !== photo));
											showError(undefined);
										}}
									/>
									{/* Moving without dragging, e.g. without a steady hand */}
									{photos.length > 1 && (
										<PhotoMovesMenu
											index={index}
											count={photos.length}
											onMove={(chosen) => move(index, chosen)}
										/>
									)}
								</View>
							)}
						/>
					</View>
				)}
			</View>
		</FormField>
	);
}
