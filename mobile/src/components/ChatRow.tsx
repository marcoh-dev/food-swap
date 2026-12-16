import { formatChatListTime } from "@food-swap/shared/dates";
import type { ChatListItem } from "@food-swap/shared/types";
import { Link } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";

import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

type ChatRowProps = {
	chat: ChatListItem;
	/** The day the list was loaded ("YYYY-MM-DD"), for the time, "Gestern" or the date */
	today: string;
};

/**
 * One chat in the Chats tab: other person, listing, last message, time and an unread dot. Opens the
 * chat. With the link in here instead of inline in `renderItem`, the React Compiler can skip rows
 * whose chat hasn't changed.
 */
export function ChatRow({ chat, today }: ChatRowProps) {
	const { t } = useTranslation();
	const name = chat.otherName ?? t("common.deletedAccount");
	const listingTitle = chat.listingTitle ?? t("common.deletedListing");
	const time = formatChatListTime(chat.lastMessageAt, new Date(today));
	// E.g. "Ungelesen, Jana, Äpfel, Hallo, 14:05"
	const label = [
		chat.unread ? t("chats.unread") : null,
		name,
		listingTitle,
		chat.lastMessage,
		time,
	]
		.filter(Boolean)
		.join(", ");

	return (
		<Link href={`/chats/${chat.id}`} asChild>
			<Pressable
				accessibilityRole="button"
				accessibilityLabel={label}
				accessibilityHint={t("chats.openHint")}
			>
				{({ pressed }) => (
					<View
						className={cn(
							"gap-0.5 border-b border-border px-6 py-3",
							pressed && "opacity-70",
						)}
					>
						<View className="flex-row items-baseline justify-between gap-2">
							<View className="min-w-0 flex-1 flex-row items-center gap-1.5">
								{chat.unread && <View className="size-2 rounded-full bg-primary" />}
								<Text
									className={cn(
										"shrink font-medium",
										chat.unread && "font-bold",
										// A deleted account isn't a person's name
										!chat.otherName && "text-muted-foreground",
									)}
									numberOfLines={1}
								>
									{name}
								</Text>
							</View>
							<Text variant="muted" className="text-sm">
								{time}
							</Text>
						</View>
						<Text variant="muted" className="text-sm" numberOfLines={1}>
							{listingTitle}
						</Text>
						{chat.lastMessage && (
							<Text
								className={cn("text-sm", chat.unread && "font-bold")}
								numberOfLines={1}
							>
								{chat.lastMessage}
							</Text>
						)}
					</View>
				)}
			</Pressable>
		</Link>
	);
}
