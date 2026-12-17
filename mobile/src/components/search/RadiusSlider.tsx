import { Slider } from "@expo/ui";
import { RADIUS_STEPS, radiusLabel } from "@food-swap/shared/radius";
import { useTranslation } from "react-i18next";
import { Platform, View } from "react-native";

import { FormField } from "@/components/FormField";
import { sliderAccessibility } from "@/components/search/sliderAccessibility";
import { SliderHost } from "@/components/search/SliderHost";

type Props = {
	radius: number | undefined;
	onValueChange: (radius: number | undefined) => void;
	disabled: boolean;
};

export function RadiusSlider({ radius, onValueChange, disabled }: Props) {
	const { t } = useTranslation();
	const position = RADIUS_STEPS.indexOf(radius);
	return (
		<FormField label={t("listings.search.radius")} description={radiusLabel(radius)}>
			<View>
				<SliderHost>
					<Slider
						min={0}
						max={RADIUS_STEPS.length - 1}
						step={1}
						value={position}
						onValueChange={(newPosition) => onValueChange(RADIUS_STEPS[newPosition])}
						disabled={disabled}
						modifiers={sliderAccessibility(
							t("listings.search.radius"),
							radiusLabel(radius),
						)}
					/>
				</SliderHost>
				{/* The iOS slider doesn't show its steps itself, unlike the one on Android */}
				{Platform.OS === "ios" && (
					<View className="flex-row justify-between px-4.5">
						{RADIUS_STEPS.map((step) => (
							<View key={step ?? "area"} className="h-1.5 w-px bg-muted-foreground" />
						))}
					</View>
				)}
			</View>
		</FormField>
	);
}
