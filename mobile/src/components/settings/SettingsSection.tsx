import type { ReactNode } from "react";
import { View } from "react-native";

import { Text } from "@/components/ui/text";

type Props = {
	title: string;
	children: ReactNode;
};

export function SettingsSection({ title, children }: Props) {
	return (
		<View className="gap-3">
			<Text variant="h3">{title}</Text>
			<View>{children}</View>
		</View>
	);
}
