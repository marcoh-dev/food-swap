import { formatDate } from "@food-swap/shared/dates";
import { formatPlace } from "@food-swap/shared/places";
import type { CurrentUser, User } from "@food-swap/shared/types";
import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { ActivityIndicator, View } from "react-native";

import { ListingsList } from "@/components/listings/ListingsList";
import { OfflineBanner } from "@/components/OfflineBanner";
import { AccountActions } from "@/components/profile/AccountActions";
import { RequireLogin } from "@/components/RequireLogin";
import { Screen } from "@/components/Screen";
import { ServerErrorNotice } from "@/components/ServerErrorNotice";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useIsOnline } from "@/hooks/useIsOnline";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useUser } from "@/hooks/useUser";

export default function Profile() {
	return (
		<RequireLogin>
			<ProfileContent />
		</RequireLogin>
	);
}

function ProfileContent() {
	const router = useRouter();
	const { data: user, isPending, isError, isFetching, refetch } = useCurrentUser();
	const profileQuery = useUser(user?.id);
	const profile = profileQuery.data;
	const isOnline = useIsOnline();
	const mutedForeground = useThemeColor("--muted-foreground");

	const hasError = isError || profileQuery.isError;

	const errorNotice = isOnline && hasError && (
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
	);

	// Without the user, there's no id to load the listings by; logging out still works
	if (!user) {
		const isLoading = isOnline && isPending;
		return (
			<Screen>
				{errorNotice}
				{isLoading ? (
					<View className="flex-1 items-center justify-center">
						<ActivityIndicator size="large" color={mutedForeground} />
					</View>
				) : (
					<>
						<SettingsButton />
						<AccountActions />
					</>
				)}
				<OfflineBanner />
			</Screen>
		);
	}

	return (
		<ListingsList
			userId={user.id}
			showOwnerActions
			emptyText="Du hast gerade keine Angebote."
			onRefresh={() => Promise.all([refetch(), profileQuery.refetch()])}
			header={
				<>
					{errorNotice}
					<SettingsButton />
					{profile ? (
						<ProfileCard
							user={user}
							profile={profile}
							onEdit={() => router.push("/profile/edit")}
						/>
					) : (
						isOnline &&
						profileQuery.isPending && (
							<ActivityIndicator color={mutedForeground} className="py-6" />
						)
					)}
					<AccountActions />
					<Text variant="h2" className="mt-6 -mb-2 font-heading text-section">
						Meine Angebote
					</Text>
				</>
			}
		/>
	);
}

/** Public data from GET /users/:id, private data (username, place) from GET /auth/me. */
function ProfileCard({
	user,
	profile,
	onEdit,
}: {
	user: CurrentUser;
	profile: User;
	onEdit: () => void;
}) {
	const foreground = useThemeColor("--foreground");

	return (
		<View className="gap-4 rounded-xl border border-border bg-card p-4">
			<View className="flex-row items-start justify-between gap-3">
				<View className="flex-1 gap-1">
					<Text variant="h2" numberOfLines={2}>
						{profile.name ?? profile.username}
					</Text>
					{profile.name ? null : <Text variant="muted">Kein Profilname vergeben.</Text>}
				</View>
				<Button
					variant="outline"
					size="icon"
					className="dark:bg-card-button"
					accessibilityLabel="Profil bearbeiten"
					onPress={onEdit}
				>
					<SymbolView
						name={{ ios: "pencil", android: "edit" }}
						size={18}
						tintColor={foreground}
					/>
				</Button>
			</View>
			<View className="gap-2.5">
				<ProfileField label="Benutzername" value={user.username} />
				<ProfileField
					label="Standort"
					value={user.place ? formatPlace(user.place) : "Kein Ort gewählt."}
				/>
				<ProfileField label="Registriert seit" value={formatDate(profile.createdAt)} />
			</View>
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

function SettingsButton() {
	const router = useRouter();
	const foreground = useThemeColor("--foreground");

	return (
		<Button
			variant="outline"
			size="icon"
			className="self-end dark:bg-card-button"
			accessibilityLabel="Einstellungen"
			onPress={() => router.push("/settings")}
		>
			<SymbolView
				name={{ ios: "gearshape", android: "settings" }}
				size={18}
				tintColor={foreground}
			/>
		</Button>
	);
}
