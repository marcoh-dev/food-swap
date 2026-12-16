import type { ChatMessage } from "@food-swap/shared/types";
import { SymbolView } from "expo-symbols";
import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlatList, View } from "react-native";

import { ChatMessageRow } from "@/components/ChatMessageRow";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useThemeColor } from "@/hooks/useThemeColor";

type ChatMessagesProps = {
	messages: ChatMessage[];
	currentUserId: string | undefined;
	otherName: string;
	/** The day the chat was loaded ("YYYY-MM-DD"), for "Heute" and "Gestern" */
	today: string;
	/** Called when the user scrolls away from the newest message or back to it. */
	onAtNewestChange: (atNewest: boolean) => void;
};

// How close to the newest message still counts as "at the newest message", in px
const AT_NEWEST_THRESHOLD = 40;

/**
 * The messages of a chat, grouped by day. Consecutive messages of the same person within the same
 * minute show the time only once, below the last of them; each message keeps its own bubble.
 * While the user is scrolled up, a button points to new messages from the other person.
 */
export function ChatMessages({
	messages,
	currentUserId,
	otherName,
	today,
	onAtNewestChange,
}: ChatMessagesProps) {
	const { t } = useTranslation();
	// An inverted list starts at the bottom, where a chat is read, and new messages appear there
	const newestFirst = useMemo(() => [...messages].reverse(), [messages]);
	const listRef = useRef<FlatList<ChatMessage>>(null);
	const primaryForeground = useThemeColor("--primary-foreground");
	const [atNewest, setAtNewest] = useState(true);
	// The newest message when the user scrolled away; anything newer arrived meanwhile
	const [newestWhenScrolledAway, setNewestWhenScrolledAway] = useState<string>();
	const newest = newestFirst[0];
	const showNewMessageButton =
		!atNewest &&
		newest !== undefined &&
		newest.id !== newestWhenScrolledAway &&
		newest.senderId !== currentUserId;

	// The list keeps its position when messages arrive, so after sending while scrolled up, jump
	// down to show the own message. The jump waits for the new message's layout: on Android, keeping
	// the position runs after it and would undo an earlier jump.
	const lastNewestId = useRef(newest?.id);

	return (
		<View className="flex-1">
			<FlatList
				ref={listRef}
				testID="chat-messages"
				onContentSizeChange={() => {
					if (!newest || newest.id === lastNewestId.current) return;

					lastNewestId.current = newest.id;
					if (newest.senderId === currentUserId) {
						listRef.current?.scrollToOffset({ offset: 0, animated: true });
					}
				}}
				inverted
				className="flex-1"
				contentContainerClassName="px-4 py-4"
				data={newestFirst}
				// Inverted: an offset of 0 is the bottom, where the newest message is
				onScroll={(event) => {
					const isAtNewest = event.nativeEvent.contentOffset.y <= AT_NEWEST_THRESHOLD;
					if (isAtNewest === atNewest) return;

					setAtNewest(isAtNewest);
					setNewestWhenScrolledAway(newest?.id);
					onAtNewestChange(isAtNewest);
				}}
				scrollEventThrottle={100}
				// Keeps the messages the user is reading in place when new ones arrive below; at the
				// newest message the list follows new messages instead
				maintainVisibleContentPosition={{
					minIndexForVisible: 0,
					autoscrollToTopThreshold: AT_NEWEST_THRESHOLD,
				}}
				keyExtractor={({ id }) => id}
				// Without it, every re-render of the list also re-renders all messages
				strictMode
				renderItem={({ item, index }) => (
					<ChatMessageRow
						message={item}
						older={newestFirst[index + 1]}
						newer={newestFirst[index - 1]}
						own={item.senderId === currentUserId}
						otherName={otherName}
						today={today}
					/>
				)}
			/>
			{showNewMessageButton && (
				<Button
					size="sm"
					// The border in the background colour sets it apart from own bubbles below it
					className="absolute bottom-3 self-center rounded-full border border-background"
					accessibilityHint={t("chats.newMessageHint")}
					onPress={() => listRef.current?.scrollToOffset({ offset: 0, animated: true })}
				>
					<SymbolView
						name={{ ios: "arrow.down", android: "arrow_downward" }}
						size={16}
						tintColor={primaryForeground}
					/>
					<Text>{t("chats.newMessage")}</Text>
				</Button>
			)}
		</View>
	);
}
