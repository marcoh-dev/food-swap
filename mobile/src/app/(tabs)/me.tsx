import { formatDate } from "@food-swap/shared/dates";
import { formatPlace } from "@food-swap/shared/places";
import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { ActivityIndicator, View } from "react-native";

import { OfflineBanner } from "@/components/OfflineBanner";
import { RequireLogin } from "@/components/RequireLogin";
import { Screen } from "@/components/Screen";
import { ServerErrorNotice } from "@/components/ServerErrorNotice";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useIsOnline } from "@/hooks/useIsOnline";
import { useLogOut } from "@/hooks/useLogOut";
import { useLogoutEverywhere } from "@/hooks/useLogoutEverywhere";
import { useNotificationsAllowed } from "@/hooks/useNotificationsAllowed";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useUser } from "@/hooks/useUser";
import { changeNotificationSettings, PUSH_SUPPORTED } from "@/lib/pushNotifications";

export default function Profile() {
	return (
		<RequireLogin>
			<ProfileContent />
		</RequireLogin>
	);
}

function ProfileContent() {
	const router = useRouter();
	const logOut = useLogOut();
	const { data: user, isPending, isError, isFetching, refetch } = useCurrentUser();
	const profileQuery = useUser(user?.id);
	const profile = profileQuery.data;
	const isOnline = useIsOnline();
	const logoutEverywhere = useLogoutEverywhere();
	const foreground = useThemeColor("--foreground");
	const mutedForeground = useThemeColor("--muted-foreground");

	const isLoading = !profile && isOnline && (isPending || (!!user && profileQuery.isPending));
	const hasError = isError || profileQuery.isError;

	return (
		<Screen>
			{isOnline && hasError && (
				<ServerErrorNotice
					message={
						profile
							? "Dein Profil konnte nicht aktualisiert werden."
							: "Dein Profil konnte nicht geladen werden."
					}
				>
					<Button
						variant="outline"
						className="self-start"
						disabled={isFetching || profileQuery.isFetching}
						onPress={() => {
							void refetch();
							void profileQuery.refetch();
						}}
					>
						<Text>Erneut versuchen</Text>
					</Button>
				</ServerErrorNotice>
			)}

			{profile ? (
				<View className="gap-4 rounded-xl border border-border bg-card p-4">
					{/* public: GET /users/:id */}
					<View className="flex-row items-start justify-between gap-3">
						<View className="flex-1 gap-1">
							<Text variant="h2" numberOfLines={2}>
								{profile.name ?? profile.username}
							</Text>
							{profile.name ? null : (
								<Text variant="muted">Kein Profilname vergeben.</Text>
							)}
						</View>
						<Button
							variant="outline"
							size="icon"
							className="dark:bg-card-button"
							accessibilityLabel="Profil bearbeiten"
							onPress={() => {
								router.push("/profile/edit");
							}}
						>
							<SymbolView
								name={{ ios: "pencil", android: "edit" }}
								size={18}
								tintColor={foreground}
							/>
						</Button>
					</View>
					<View className="gap-2.5">
						{/* private: GET /auth/me */}
						{user && (
							<>
								<ProfileField label="Benutzername" value={user.username} />
								<ProfileField
									label="Standort"
									value={
										user.place ? formatPlace(user.place) : "Kein Ort gewählt."
									}
								/>
							</>
						)}
						<ProfileField
							label="Registriert seit"
							value={formatDate(profile.createdAt)}
						/>
					</View>
				</View>
			) : isLoading ? (
				<View className="flex-1 items-center justify-center">
					<ActivityIndicator size="large" color={mutedForeground} />
				</View>
			) : null}

			{!isLoading && (
				<>
					{PUSH_SUPPORTED && <NotificationsSetting />}
					<Button
						variant="outline"
						disabled={logOut.isPending}
						onPress={() => logOut.mutate()}
					>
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
								Abmelden auf allen Geräten hat nicht geklappt. Bitte versuche es
								nochmal.
							</Text>
						)}
					</View>
				</>
			)}
			<OfflineBanner loadedAt={profile && profileQuery.dataUpdatedAt} />
		</Screen>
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

function ProfileField({ label, value }: { label: string; value: string }) {
	return (
		<View className="flex-row">
			<Text variant="muted" className="w-26">
				{label}:
			</Text>
			<Text className="flex-1 text-body-small" android_hyphenationFrequency="normal">
				{value}
			</Text>
		</View>
	);
}
