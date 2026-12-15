import { useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { ActivityIndicator } from "react-native";
import { z } from "zod";

import { isNotFoundError } from "@/api/request";
import { ListingsList } from "@/components/listings/ListingsList";
import { ProfileHeader } from "@/components/profile/ProfileHeader";
import { ServerErrorNotice } from "@/components/ServerErrorNotice";
import { StateScreen } from "@/components/StateScreen";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useIsOnline } from "@/hooks/useIsOnline";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useUser } from "@/hooks/useUser";
import { HOME_ROUTE } from "@/lib/routes";

/** Another user's public profile: their name and their visible listings. */
export default function UserProfile() {
	const { t } = useTranslation();
	const { id } = useLocalSearchParams<{ id: string }>();
	// Invalid IDs would get a 400 from the backend, which is retried like a server error
	const isValidId = z.uuid().safeParse(id).success;

	const {
		data: profile,
		error,
		isError,
		isFetching,
		isPending,
		refetch,
	} = useUser(isValidId ? id : undefined);
	const isOnline = useIsOnline();
	const mutedForeground = useThemeColor("--muted-foreground");

	if (!isValidId || isNotFoundError(error)) {
		return <UserNotFound />;
	}

	const name = profile ? (profile.name ?? profile.username) : undefined;

	let header;
	if (profile) {
		header = <ProfileHeader profile={profile} />;
	} else if (isOnline && isError) {
		header = (
			<ServerErrorNotice message={t("profile.loadErrorOther")}>
				<Button
					variant="outline"
					className="self-start"
					disabled={isFetching}
					onPress={() => void refetch()}
				>
					<Text>{t("common.retry")}</Text>
				</Button>
			</ServerErrorNotice>
		);
	} else if (isOnline && isPending) {
		header = <ActivityIndicator color={mutedForeground} className="py-6" />;
	}

	return (
		<ListingsList
			userId={id}
			hasNativeHeader
			title={name && t("profile.listings.ofUser", { name })}
			emptyText={t("profile.listings.emptyOther")}
			onRefresh={() => refetch()}
			header={header}
		/>
	);
}

function UserNotFound() {
	const { t } = useTranslation();
	const router = useRouter();

	return (
		<StateScreen>
			<Text variant="h2">{t("profile.notFound.title")}</Text>
			<Text variant="muted">{t("profile.notFound.text")}</Text>
			<Button className="self-start" onPress={() => router.dismissTo(HOME_ROUTE)}>
				<Text>{t("listings.notFound.back")}</Text>
			</Button>
		</StateScreen>
	);
}
