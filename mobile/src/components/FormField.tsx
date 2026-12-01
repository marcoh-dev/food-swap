import type { ReactNode } from "react";
import { View } from "react-native";

import { Text } from "@/components/ui/text";

type Props = {
	label: string;
	description?: string;
	error?: string;
	/** The field itself, e.g. a text input, a select or radio buttons. */
	children: ReactNode;
};

/** A form field's label above it, and its optional description and error text below it. */
export function FormField({ label, description, error, children }: Props) {
	return (
		<View className="gap-2">
			<Text variant="small">{label}</Text>
			{children}
			{/* Below the field like on the web */}
			{description ? <Text variant="muted">{description}</Text> : null}
			{error ? <Text className="text-body-small text-destructive">{error}</Text> : null}
		</View>
	);
}
