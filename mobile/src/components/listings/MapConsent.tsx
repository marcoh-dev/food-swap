import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";

type Props = {
	onAgree: () => void;
};

/** Before the map loads from OpenFreeMap: what is sent there, and "Karte laden". */
export function MapConsent({ onAgree }: Props) {
	return (
		<View className="absolute inset-0 items-center justify-center gap-3 bg-muted p-6">
			<Text variant="large" role="heading" className="text-center">
				Karte von OpenFreeMap
			</Text>
			<Text variant="muted" className="text-center">
				Die Karte wird von einem externen Server (OpenFreeMap) geladen. Dabei werden deine
				IP-Adresse und der angezeigte Kartenausschnitt übertragen. Deinen Standort selbst
				speichert FoodSwap nicht.
			</Text>
			{/* Outline like the map's buttons: an offer, not a call to action */}
			<Button variant="outline" className="dark:bg-card-button" onPress={onAgree}>
				<Text>Karte laden</Text>
			</Button>
		</View>
	);
}
