import { TIME_ZONE } from "@food-swap/shared/dates";
import type { User } from "@food-swap/shared/types";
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
import { cn } from "@/lib/utils";

const OPTICAL_OFFSET: Record<string, string> = {
	J: "-translate-x-[2px]",
};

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
						<ProfileHeader profile={profile} />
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

function ProfileHeader({ profile }: { profile: User }) {
	const year = new Date(profile.createdAt).toLocaleDateString("de-DE", {
		year: "numeric",
		timeZone: TIME_ZONE,
	});
	const displayName = profile.name ?? profile.username;
	const initial = displayName.charAt(0).toUpperCase();
	const { t } = useTranslation();

	return (
		<View className="items-center gap-1">
			<View className="w-full justify-center">
				<Text variant="h2" numberOfLines={2} className="mx-14 text-center">
					{displayName}
				</Text>
				<View className="absolute inset-y-0 right-0 justify-center">
					<SettingsButton />
				</View>
			</View>
			<Text variant="muted">{t("profile.memberSince", { year })}</Text>
			<View className="mt-4 size-[86px] items-center justify-center rounded-full bg-secondary">
				<Text
					variant="h1"
					className={cn("text-secondary-foreground", OPTICAL_OFFSET[initial])}
				>
					{initial}
				</Text>
			</View>
		</View>
	);
}
