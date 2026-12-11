import { TIME_ZONE } from "@food-swap/shared/dates";
import type { User } from "@food-swap/shared/types";
import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { ActivityIndicator, View } from "react-native";

import { ListingsList } from "@/components/listings/ListingsList";
import { OfflineBanner } from "@/components/OfflineBanner";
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
						<ProfileHeader profile={profile} />
					) : (
						isOnline &&
						profileQuery.isPending && (
							<ActivityIndicator color={mutedForeground} className="py-6" />
						)
					)}
					<Text variant="h2" className="mt-6 -mb-2 font-heading text-section">
						Meine Angebote
					</Text>
				</>
			}
		/>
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

function ProfileHeader({ profile }: { profile: User }) {
	const year = new Date(profile.createdAt).toLocaleDateString("de-DE", {
		year: "numeric",
		timeZone: TIME_ZONE,
	});
	const displayName = profile.name ?? profile.username;
	const initial = displayName.charAt(0).toUpperCase();

	return (
		<View className="items-center gap-1">
			<Text variant="h2" numberOfLines={2} className="text-center">
				{displayName}
			</Text>
			<Text variant="muted">{`Dabei seit ${year}`}</Text>
			<View className="size-[86px] items-center justify-center rounded-full bg-primary">
				<Text variant="h1">{initial}</Text>
			</View>
		</View>
	);
}
