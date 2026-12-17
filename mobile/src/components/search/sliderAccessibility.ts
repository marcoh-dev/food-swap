import { semantics } from "@expo/ui/jetpack-compose/modifiers";

/** Android: what TalkBack reads for a slider; it has no field for the value, so both are in one text. */
export function sliderAccessibility(label: string, value: string) {
	return [semantics({ contentDescription: `${label}: ${value}` })];
}
