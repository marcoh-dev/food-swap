import { View } from "react-native";

import { PermissionSwitch } from "@/components/settings/PermissionSwitch";
import { Text } from "@/components/ui/text";

type Props = {
	label: string;
	hint: string;
	/** Undefined while the permission is still being read; the switch is disabled until then */
	value: boolean | undefined;
	onValueChange: (value: boolean) => void;
};

/** A setting with a native switch on the right and a hint below the label. */
export function PermissionSwitchRow({ label, hint, value, onValueChange }: Props) {
	return (
		<View className="gap-2">
			<View className="flex-row items-center justify-between gap-4">
				<Text className="flex-1">{label}</Text>
				<PermissionSwitch
					value={value ?? false}
					onValueChange={onValueChange}
					accessibilityLabel={label}
					disabled={value === undefined}
				/>
			</View>
			<Text variant="muted">{hint}</Text>
		</View>
	);
}
