import { Host, Toggle } from "@expo/ui/swift-ui";
import { disabled as disabledModifier, labelsHidden } from "@expo/ui/swift-ui/modifiers";

import type { PermissionSwitchProps } from "@/lib/permissionSwitchProps";

/** iOS: the native SwiftUI switch. The surrounding row draws the label and the hint. */
export function PermissionSwitch({
	value,
	onValueChange,
	disabled,
	accessibilityLabel,
}: PermissionSwitchProps) {
	return (
		<Host matchContents>
			<Toggle
				modifiers={[labelsHidden(), disabledModifier(disabled)]}
				isOn={value}
				onIsOnChange={onValueChange}
				label={accessibilityLabel}
			/>
		</Host>
	);
}
