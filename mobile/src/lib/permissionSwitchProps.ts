export type PermissionSwitchProps = {
	value: boolean;
	onValueChange: (value: boolean) => void;
	disabled?: boolean;
	accessibilityLabel: string;
};
