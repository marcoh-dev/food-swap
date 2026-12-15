import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useTranslation } from "react-i18next";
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
import { ProfileHeader } from "@/components/profile/ProfileHeader";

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
	const { t } = useTranslation();

	const hasError = isError || profileQuery.isError;

	const errorNotice = isOnline && hasError && (
		<ServerErrorNotice message={profile ? t("profile.refreshError") : t("profile.loadError")}>
			<Button
				variant="outline"
				className="self-start"
				disabled={isFetching || profileQuery.isFetching}
				onPress={() => {
					void refetch();
					void profileQuery.refetch();
				}}
			>
				<Text>{t("common.retry")}</Text>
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
					<SettingsButton />
				)}
				<OfflineBanner />
			</Screen>
		);
	}

	return (
		<ListingsList
			userId={user.id}
			showOwnerActions
			title={t("profile.listings.mine")}
			emptyText={t("profile.listings.emptyMine")}
			onRefresh={() => Promise.all([refetch(), profileQuery.refetch()])}
			header={
				<>
					{errorNotice}
					{profile ? (
						<ProfileHeader profile={profile} action={<SettingsButton />} />
					) : (
						<>
							<SettingsButton />
							{isOnline && profileQuery.isPending && (
								<ActivityIndicator color={mutedForeground} className="py-6" />
							)}
						</>
					)}
				</>
			}
		/>
	);
}

function SettingsButton() {
	const router = useRouter();
	const foreground = useThemeColor("--foreground");
	const { t } = useTranslation();

	return (
		<Button
			variant="ghost"
			size="icon"
			className="self-end"
			accessibilityLabel={t("profile.settings.title")}
			onPress={() => router.push("/settings")}
		>
			<SymbolView
				name={{ ios: "gearshape", android: "settings" }}
				size={32}
				tintColor={foreground}
			/>
		</Button>
	);
}
