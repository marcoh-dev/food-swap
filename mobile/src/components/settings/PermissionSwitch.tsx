import { Host, Switch } from "@expo/ui/jetpack-compose";
import { semantics } from "@expo/ui/jetpack-compose/modifiers";

import type { PermissionSwitchProps } from "@/lib/permissionSwitchProps";

/** Android: the native Material switch. The surrounding row draws the label and the hint. */
export function PermissionSwitch({
	value,
	onValueChange,
	disabled,
	accessibilityLabel,
}: PermissionSwitchProps) {
	return (
		<Host matchContents>
			<Switch
				value={value}
				enabled={!disabled}
				onCheckedChange={onValueChange}
				modifiers={[semantics({ contentDescription: accessibilityLabel })]}
			/>
		</Host>
	);
}
