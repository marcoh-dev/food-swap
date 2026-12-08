import { LISTING_IMAGES_MAX } from "@food-swap/shared/schemas/listing";
import { Image } from "expo-image";
import {
	launchCameraAsync,
	launchImageLibraryAsync,
	requestCameraPermissionsAsync,
} from "expo-image-picker";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { ActivityIndicator, Alert, Linking, Pressable, View } from "react-native";

import { FormField } from "@/components/FormField";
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

type Props = {
	/** The photos in order; the first is the cover. */
	photos: FormPhoto[];
	onChange: (photos: FormPhoto[]) => void;
};

/** Opens the camera, or explains how to allow it when access is denied. */
async function launchCamera() {
	const { granted } = await requestCameraPermissionsAsync();
	if (granted) return launchCameraAsync({ mediaTypes: ["images"] });

	Alert.alert(
		"Kein Zugriff auf die Kamera",
		"Erlaube den Kamerazugriff in den Einstellungen, um ein Foto aufzunehmen.",
		[
			{ text: "Abbrechen", style: "cancel" },
			{ text: "Einstellungen öffnen", onPress: () => void Linking.openSettings() },
		],
	);
}

/**
 * A listing's photos in slots: the photos, then empty slots. The next free slot opens a sheet to
 * choose from the gallery or take a photo; new photos are compressed right away.
 */
export function PhotoField({ photos, onChange }: Props) {
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string>();
	const mutedForeground = useThemeColor("--muted-foreground");
	const overlayForeground = useThemeColor("--overlay-foreground");
	const spaceLeft = LISTING_IMAGES_MAX - photos.length;

	async function addPhotos(source: PhotoSource) {
		setError(undefined);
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
				setError(`Du kannst maximal ${LISTING_IMAGES_MAX} Fotos hinzufügen.`);
			}
			const picked = result.assets.slice(0, spaceLeft);
			const compressed = await Promise.all(picked.map((asset) => compressPhoto(asset.uri)));
			// The picker's and camera's originals (several MB each) aren't needed anymore
			result.assets.forEach((asset) => deletePhoto(asset.uri));
			onChange([...photos, ...compressed.map((photo) => ({ uri: photo.uri }))]);
		} catch {
			setError(
				source === "camera"
					? "Das Foto konnte nicht geladen werden."
					: "Die Fotos konnten nicht geladen werden.",
			);
		} finally {
			setLoading(false);
		}
	}

	return (
		<FormField
			label="Fotos"
			description={`Bis zu ${LISTING_IMAGES_MAX} Fotos, das erste ist das Titelbild.`}
			error={error}
		>
			<View className="flex-row gap-3">
				{photos.map((photo, i) => (
					<View key={photo.uri} className="size-24 overflow-hidden rounded-md">
						<Image source={{ uri: photo.uri }} style={{ flex: 1 }} contentFit="cover" />
						{i === 0 && (
							<View className="absolute inset-x-0 bottom-0 bg-overlay py-0.5">
								<Text className="text-center text-xs text-overlay-foreground">
									Titelbild
								</Text>
							</View>
						)}
						<Pressable
							onPress={() => {
								discardPhoto(photo);
								onChange(photos.filter((other) => other !== photo));
							}}
							className="absolute top-1 right-1 rounded-full bg-overlay p-1"
							accessibilityRole="button"
							accessibilityLabel={`Foto ${i + 1} entfernen`}
							hitSlop={8}
						>
							<SymbolView
								name={{ ios: "xmark", android: "close" }}
								tintColor={overlayForeground}
								size={14}
							/>
						</Pressable>
					</View>
				))}
				{Array.from({ length: spaceLeft }, (_, i) =>
					// Only the next free slot adds photos, so there are no gaps
					i === 0 ? (
						<PhotoSourceSheet key="add" onSelect={(source) => void addPhotos(source)}>
							{(open) => (
								<Pressable
									onPress={open}
									disabled={loading}
									className="size-24 items-center justify-center rounded-md border-2 border-dashed border-border"
									accessibilityRole="button"
									accessibilityLabel="Foto hinzufügen"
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
		</FormField>
	);
}
