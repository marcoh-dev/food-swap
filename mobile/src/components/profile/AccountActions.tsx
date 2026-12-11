import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useIsOnline } from "@/hooks/useIsOnline";
import { useLogOut } from "@/hooks/useLogOut";
import { useLogoutEverywhere } from "@/hooks/useLogoutEverywhere";
import { useNotificationsAllowed } from "@/hooks/useNotificationsAllowed";
import { changeNotificationSettings, PUSH_SUPPORTED } from "@/lib/pushNotifications";

/** Notifications, logging out and logging out everywhere. */
export function AccountActions() {
	const logOut = useLogOut();
	const logoutEverywhere = useLogoutEverywhere();
	const isOnline = useIsOnline();

	return (
		<>
			{PUSH_SUPPORTED && <NotificationsSetting />}
			<Button variant="outline" disabled={logOut.isPending} onPress={() => logOut.mutate()}>
				<Text>Abmelden</Text>
			</Button>
			<View className="gap-2">
				<Button
					variant="outline"
					disabled={!isOnline || logoutEverywhere.isPending}
					onPress={() => logoutEverywhere.mutate()}
				>
					<Text>Überall abmelden</Text>
				</Button>
				<Text variant="muted">Auf allen Geräten abmelden.</Text>
				{logoutEverywhere.isError && (
					<Text className="text-destructive">
						Abmelden auf allen Geräten hat nicht geklappt. Bitte versuche es nochmal.
					</Text>
				)}
			</View>
		</>
	);
}

function NotificationsSetting() {
	const { allowed, refresh } = useNotificationsAllowed();

	return (
		<View className="gap-2">
			<Button
				variant="outline"
				onPress={() => {
					void changeNotificationSettings().then(() => refresh());
				}}
			>
				<Text>
					{allowed === undefined
						? "Benachrichtigungen"
						: allowed
							? "Benachrichtigungen deaktivieren"
							: "Benachrichtigungen aktivieren"}
				</Text>
			</Button>
			{allowed !== undefined && (
				<Text variant="muted">
					{allowed
						? "Aktiviert: Du erfährst sofort von neuen Nachrichten, auch wenn die App geschlossen ist."
						: "Deaktiviert: Neue Nachrichten siehst du erst, wenn du die App öffnest."}
				</Text>
			)}
		</View>
	);
}
