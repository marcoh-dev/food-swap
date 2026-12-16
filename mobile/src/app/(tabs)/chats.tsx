import { CHATS_QUERY_KEY } from "@food-swap/shared/chat-cache";
import { getBerlinDay } from "@food-swap/shared/dates";
import { useQueryClient } from "@tanstack/react-query";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, FlatList, Platform, RefreshControl, View } from "react-native";

import { ChatRow } from "@/components/ChatRow";
import { OfflineBanner } from "@/components/OfflineBanner";
import { RequireLogin } from "@/components/RequireLogin";
import { Screen } from "@/components/Screen";
import { ServerErrorNotice } from "@/components/ServerErrorNotice";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useChats } from "@/hooks/useChats";
import { useIsOnline } from "@/hooks/useIsOnline";
import { useThemeColor } from "@/hooks/useThemeColor";
import { formatLoadedAt } from "@/lib/date";
import { tabSnapshotScrollProps } from "@/lib/tabSnapshot";
import { cn } from "@/lib/utils";

export default function Chats() {
	return (
		<RequireLogin>
			<ChatList />
		</RequireLogin>
	);
}

function ChatList() {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const { data, dataUpdatedAt, isPending, isError, isFetching, refetch } = useChats();
	const mutedForeground = useThemeColor("--muted-foreground");
	const card = useThemeColor("--card");
	const isOnline = useIsOnline();
	const [isRefreshing, setIsRefreshing] = useState(false);

	async function refresh() {
		if (!isOnline) {
			return;
		}

		setIsRefreshing(true);
		// Reloads the list and the badge; chats opened before are marked as outdated, so they
		// reload when opened again instead of showing their cached messages
		await queryClient.invalidateQueries({ queryKey: CHATS_QUERY_KEY });
		setIsRefreshing(false);
	}

	const heading = <Text variant="h1">{t("chats.title")}</Text>;
	const errorNotice = isOnline && isError && (
		<ServerErrorNotice
			message={
				data
					? t("chats.errors.refreshList", { time: formatLoadedAt(dataUpdatedAt) })
					: t("chats.errors.loadList")
			}
		>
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

	if (!data) {
		return (
			<Screen>
				{heading}
				{isPending && isOnline && (
					<View className="flex-1 items-center justify-center">
						<ActivityIndicator size="large" color={mutedForeground} />
					</View>
				)}
				{errorNotice}
				<OfflineBanner />
			</Screen>
		);
	}

	const today = getBerlinDay(new Date(dataUpdatedAt));

	// The list must be the screen's first child, like on the Angebote tab (iOS tab bar insets).
	return (
		<View className="flex-1 bg-background">
			<FlatList
				{...tabSnapshotScrollProps}
				className="bg-background"
				// No extra space below the last row: its own padding and border end the list
				contentInsetAdjustmentBehavior="automatic"
				data={data}
				keyExtractor={({ id }) => id}
				ListHeaderComponent={
					<View
						className={cn(
							"gap-4 border-b border-border px-6 pb-4",
							// iOS adds the status bar inset itself (contentInsetAdjustmentBehavior)
							Platform.OS === "android" ? "pt-safe-offset-6" : "pt-6",
						)}
					>
						{heading}
						{errorNotice}
					</View>
				}
				ListEmptyComponent={
					<View className="items-center gap-2 px-6 py-12">
						<SymbolView
							name={{ ios: "bubble.left.and.bubble.right", android: "forum" }}
							size={32}
							tintColor={mutedForeground}
						/>
						<Text variant="large">{t("chats.empty.title")}</Text>
						<Text variant="muted" className="text-center">
							{t("chats.empty.text")}
						</Text>
					</View>
				}
				refreshControl={
					<RefreshControl
						refreshing={isRefreshing}
						onRefresh={refresh}
						tintColor={mutedForeground}
						colors={mutedForeground ? [mutedForeground] : undefined}
						progressBackgroundColor={card}
					/>
				}
				// Without it, every re-render of the list also re-renders all rows
				strictMode
				renderItem={({ item }) => <ChatRow chat={item} today={today} />}
			/>
			<OfflineBanner loadedAt={dataUpdatedAt} />
		</View>
	);
}
