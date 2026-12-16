import { isSameMessageGroup } from "@food-swap/shared/chat-messages";
import { formatDayLabel, formatTime, getBerlinDay } from "@food-swap/shared/dates";
import type { ChatMessage } from "@food-swap/shared/types";
import { useTranslation } from "react-i18next";
import { View } from "react-native";

import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

type ChatMessageRowProps = {
	message: ChatMessage;
	/** The messages before and after it, for the day, the groups and the time */
	older: ChatMessage | undefined;
	newer: ChatMessage | undefined;
	own: boolean;
	otherName: string;
	/** "YYYY-MM-DD", for "Heute" and "Gestern" */
	today: string;
};

/**
 * A message in `ChatMessages`, with the day above the first one of a day. Its own component
 * instead of inline in `renderItem`, so the React Compiler can skip it when a new message only
 * changes its position in the list.
 */
export function ChatMessageRow({
	message,
	older,
	newer,
	own,
	otherName,
	today,
}: ChatMessageRowProps) {
	const { t } = useTranslation();
	const newDay =
		!older ||
		getBerlinDay(new Date(older.createdAt)) !== getBerlinDay(new Date(message.createdAt));
	const startsGroup = !older || !isSameMessageGroup(older, message);
	const showTime = !newer || !isSameMessageGroup(message, newer);
	const time = formatTime(message.createdAt);

	return (
		<View
			className={cn(
				// Grouped bubbles sit closer together
				!startsGroup
					? "pt-0.5"
					: older && older.senderId !== message.senderId
						? "pt-5"
						: "pt-3",
			)}
		>
			{newDay && (
				// A line on both sides of the day, like on the web
				<View className="flex-row items-center gap-2 pt-2 pb-3">
					<View className="h-px flex-1 bg-border" />
					<Text variant="muted" className="text-xs">
						{formatDayLabel(message.createdAt, new Date(today))}
					</Text>
					<View className="h-px flex-1 bg-border" />
				</View>
			)}
			<View
				className={cn(
					"max-w-[80%] gap-1",
					own ? "items-end self-end" : "items-start self-start",
				)}
				accessible
				accessibilityLabel={`${own ? t("chats.you") : otherName}: ${message.content}, ${time}`}
			>
				<View
					className={cn(
						"rounded-2xl px-3 py-2",
						own ? "bg-primary" : "bg-muted",
						// On the sender's side: the last bubble of a group gets a square bottom corner like on
						// the web; where bubbles of a group meet, the corners are only slightly rounded
						own
							? showTime
								? "rounded-br-none"
								: "rounded-br-sm"
							: showTime
								? "rounded-bl-none"
								: "rounded-bl-sm",
						!startsGroup && (own ? "rounded-tr-sm" : "rounded-tl-sm"),
					)}
				>
					{/* 16 px like common messenger apps, smaller than the app's body text */}
					<Text
						className={cn(
							"text-base",
							own ? "text-primary-foreground" : "text-foreground",
						)}
					>
						{message.content}
					</Text>
				</View>
				{showTime && (
					// Indented like the bubble's text, like on the web
					<Text variant="muted" className="px-3 text-xs">
						{time}
					</Text>
				)}
			</View>
		</View>
	);
}
