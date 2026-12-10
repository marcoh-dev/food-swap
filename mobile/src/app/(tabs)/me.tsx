import { formatDate } from "@food-swap/shared/dates";
import { formatPlace } from "@food-swap/shared/places";
import type { CurrentUser, User } from "@food-swap/shared/types";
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
	const { t } = useTranslation();
	const router = useRouter();
	const { data: user, isPending, isError, isFetching, refetch } = useCurrentUser();
	const profileQuery = useUser(user?.id);
	const profile = profileQuery.data;
	const isOnline = useIsOnline();
	const mutedForeground = useThemeColor("--muted-foreground");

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
					<AccountActions />
				)}
				<OfflineBanner />
			</Screen>
		);
	}

	return (
		<ListingsList
			userId={user.id}
			showOwnerActions
			emptyText={t("profile.listings.emptyMine")}
			onRefresh={() => Promise.all([refetch(), profileQuery.refetch()])}
			header={
				<>
					{errorNotice}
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
						{t("profile.listings.mine")}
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
	const { t } = useTranslation();
	const foreground = useThemeColor("--foreground");

	return (
		<View className="gap-4 rounded-xl border border-border bg-card p-4">
			<View className="flex-row items-start justify-between gap-3">
				<View className="flex-1 gap-1">
					<Text variant="h2" numberOfLines={2}>
						{profile.name ?? profile.username}
					</Text>
					{profile.name ? null : <Text variant="muted">{t("profile.noName")}</Text>}
				</View>
				<Button
					variant="outline"
					size="icon"
					className="dark:bg-card-button"
					accessibilityLabel={t("profile.edit")}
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
				<ProfileField label={t("profile.username")} value={user.username} />
				<ProfileField
					label={t("profile.place")}
					value={user.place ? formatPlace(user.place) : t("profile.noPlace")}
				/>
				<ProfileField
					label={t("profile.registeredSince")}
					value={formatDate(profile.createdAt)}
				/>
			</View>
		</View>
	);
}

/** Notifications, logging out and logging out everywhere. */
function AccountActions() {
	const { t } = useTranslation();
	const logOut = useLogOut();
	const logoutEverywhere = useLogoutEverywhere();
	const isOnline = useIsOnline();

	return (
		<>
			{PUSH_SUPPORTED && <NotificationsSetting />}
			<Button variant="outline" disabled={logOut.isPending} onPress={() => logOut.mutate()}>
				<Text>{t("profile.logout")}</Text>
			</Button>
			<View className="gap-2">
				<Button
					variant="outline"
					disabled={!isOnline || logoutEverywhere.isPending}
					onPress={() => logoutEverywhere.mutate()}
				>
					<Text>{t("profile.logoutEverywhere.button")}</Text>
				</Button>
				<Text variant="muted">{t("profile.logoutEverywhere.hint")}</Text>
				{logoutEverywhere.isError && (
					<Text className="text-destructive">{t("toasts.logoutEverywhereError")}</Text>
				)}
			</View>
		</>
	);
}

function NotificationsSetting() {
	const { t } = useTranslation();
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
						? t("profile.notifications.label")
						: allowed
							? t("profile.notifications.disable")
							: t("profile.notifications.enable")}
				</Text>
			</Button>
			{allowed !== undefined && (
				<Text variant="muted">
					{allowed
						? t("profile.notifications.enabled")
						: t("profile.notifications.disabled")}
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
