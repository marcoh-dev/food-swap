import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";

type Props = {
	onAgree: () => void;
};

/** Before the map loads from OpenFreeMap: what is sent there, and "Karte laden". */
export function MapConsent({ onAgree }: Props) {
	const { t } = useTranslation();
	return (
		<View className="absolute inset-0 items-center justify-center gap-3 bg-muted p-6">
			<Text variant="large" role="heading" className="text-center">
				{t("listings.map.consentTitle")}
			</Text>
			<Text variant="muted" className="text-center">
				{t("listings.map.consentText")}
			</Text>
			{/* Outline like the map's buttons: an offer, not a call to action */}
			<Button variant="outline" className="dark:bg-card-button" onPress={onAgree}>
				<Text>{t("listings.map.consentLoad")}</Text>
			</Button>
		</View>
	);
}
