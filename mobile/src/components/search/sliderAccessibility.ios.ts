import { accessibilityLabel, accessibilityValue } from "@expo/ui/swift-ui/modifiers";

/** iOS: what VoiceOver reads for a slider, e.g. "Umkreis" and "+10 km" instead of a percentage. */
export function sliderAccessibility(label: string, value: string) {
	return [accessibilityLabel(label), accessibilityValue(value)];
}
