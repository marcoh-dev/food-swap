import { LISTING_IMAGES_MAX } from "@food-swap/shared/schemas/listing";
import { Image } from "expo-image";
import {
	launchCameraAsync,
	launchImageLibraryAsync,
	requestCameraPermissionsAsync,
} from "expo-image-picker";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Alert, Linking, Pressable, View } from "react-native";

import { FormField } from "@/components/FormField";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { compressPhoto, deletePhoto, discardPhoto, type FormPhoto } from "@/lib/photos";

type Source = "library" | "camera";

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
 * A listing's photos: chosen from the gallery or taken with the camera, compressed right away,
 * shown as thumbnails next to the saved ones.
 */
export function PhotoField({ photos, onChange }: Props) {
	const [loading, setLoading] = useState<Source>();
	const [error, setError] = useState<string>();
	const spaceLeft = LISTING_IMAGES_MAX - photos.length;

	async function addPhotos(source: Source) {
		setError(undefined);
		setLoading(source);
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
			setLoading(undefined);
		}
	}

	return (
		<FormField
			label="Fotos"
			description={`Bis zu ${LISTING_IMAGES_MAX} Fotos, das erste ist das Titelbild.`}
			error={error}
		>
			{photos.length > 0 && (
				<View className="flex-row gap-3">
					{photos.map((photo, i) => (
						<View key={photo.uri} className="size-24 overflow-hidden rounded-md">
							<Image
								source={{ uri: photo.uri }}
								style={{ flex: 1 }}
								contentFit="cover"
							/>
							<Pressable
								onPress={() => {
									discardPhoto(photo);
									onChange(photos.filter((other) => other !== photo));
								}}
								className="absolute top-1 right-1 rounded-full bg-black/60 p-1"
								accessibilityRole="button"
								accessibilityLabel={`Foto ${i + 1} entfernen`}
								hitSlop={8}
							>
								<SymbolView
									name={{ ios: "xmark", android: "close" }}
									tintColor="white"
									size={14}
								/>
							</Pressable>
						</View>
					))}
				</View>
			)}
			{spaceLeft > 0 && (
				<View className="flex-row flex-wrap gap-3">
					<Button
						variant="outline"
						disabled={loading !== undefined}
						onPress={() => void addPhotos("library")}
					>
						<Text>
							{loading === "library" ? "Fotos werden geladen …" : "Aus Galerie"}
						</Text>
					</Button>
					<Button
						variant="outline"
						disabled={loading !== undefined}
						onPress={() => void addPhotos("camera")}
					>
						<Text>
							{loading === "camera" ? "Foto wird geladen …" : "Foto aufnehmen"}
						</Text>
					</Button>
				</View>
			)}
		</FormField>
	);
}
