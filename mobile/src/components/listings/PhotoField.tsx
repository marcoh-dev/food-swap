import { LISTING_IMAGES_MAX } from "@food-swap/shared/schemas/listing";
import { Image } from "expo-image";
import { launchImageLibraryAsync } from "expo-image-picker";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { FormField } from "@/components/FormField";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { compressPhoto, deletePhoto } from "@/lib/photos";

type Props = {
	/** Local URIs of the compressed photos, in order; the first is the cover. */
	photos: string[];
	onChange: (photos: string[]) => void;
};

/** Photos for a new listing: chosen from the gallery, compressed right away, shown as thumbnails. */
export function PhotoField({ photos, onChange }: Props) {
	const [isPicking, setIsPicking] = useState(false);
	const [error, setError] = useState<string>();
	const spaceLeft = LISTING_IMAGES_MAX - photos.length;

	async function pickPhotos() {
		setError(undefined);
		setIsPicking(true);
		try {
			// The system photo picker needs no permission
			const result = await launchImageLibraryAsync({
				mediaTypes: ["images"],
				allowsMultipleSelection: true,
				selectionLimit: spaceLeft,
				orderedSelection: true,
			});
			if (result.canceled) return;

			// Older Android versions ignore the limit
			if (result.assets.length > spaceLeft) {
				setError(`Du kannst maximal ${LISTING_IMAGES_MAX} Fotos hinzufügen.`);
			}
			const picked = result.assets.slice(0, spaceLeft);
			const compressed = await Promise.all(picked.map((asset) => compressPhoto(asset.uri)));
			// The picker's copies of the originals (several MB each) aren't needed anymore
			result.assets.forEach((asset) => deletePhoto(asset.uri));
			onChange([...photos, ...compressed.map((photo) => photo.uri)]);
		} catch {
			setError("Die Fotos konnten nicht geladen werden.");
		} finally {
			setIsPicking(false);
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
					{photos.map((uri, i) => (
						<View key={uri} className="size-24 overflow-hidden rounded-md">
							<Image source={{ uri }} style={{ flex: 1 }} contentFit="cover" />
							<Pressable
								onPress={() => {
									deletePhoto(uri);
									onChange(photos.filter((photo) => photo !== uri));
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
				<Button
					variant="outline"
					className="self-start"
					disabled={isPicking}
					onPress={() => void pickPhotos()}
				>
					<Text>{isPicking ? "Fotos werden geladen …" : "Aus Galerie"}</Text>
				</Button>
			)}
		</FormField>
	);
}
