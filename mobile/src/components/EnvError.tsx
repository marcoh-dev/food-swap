/* eslint-disable i18next/no-literal-string -- only developers see this screen; developer texts stay English (README "UI texts") */
import { ScrollView } from "react-native";

import { Text } from "@/components/ui/text";

type Props = {
	message: string;
};

export function EnvError({ message }: Props) {
	return (
		<ScrollView
			className="flex-1 bg-background"
			contentContainerClassName="gap-4 p-safe-offset-6"
			accessibilityRole="alert"
		>
			<Text variant="h2">Invalid configuration</Text>
			<Text>
				Check EXPO_PUBLIC_API_URL in mobile/.env.local, then restart the app with “pnpm
				mobile --clear”.
			</Text>
			<Text variant="code">{message}</Text>
		</ScrollView>
	);
}
