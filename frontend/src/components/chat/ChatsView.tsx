"use client";

import { cn } from "cn";
import { MessagesSquareIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useT } from "next-i18next/client";
import { useEffect, useRef } from "react";

import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { useChats } from "@/lib/chatQueries";

import { ChatConversation } from "./ChatConversation";
import { ChatList } from "./ChatList";

type ChatsViewProps = {
	currentUserId: string;
	selectedChatId: string | null;
};

export function ChatsView({ currentUserId, selectedChatId }: ChatsViewProps) {
	const { t } = useT();
	const router = useRouter();
	const { data: chats = null, error, refetch } = useChats();

	const headingRef = useRef<HTMLHeadingElement>(null);
	const previousChatId = useRef(selectedChatId);

	useEffect(() => {
		const closedChatId = previousChatId.current;
		previousChatId.current = selectedChatId;
		if (!closedChatId || selectedChatId) return;

		const item = document.querySelector<HTMLElement>(`[data-chat-id="${closedChatId}"]`);
		(item ?? headingRef.current)?.focus();
	}, [selectedChatId]);

	function selectChat(chatId: string | null) {
		router.push(chatId ? `/chats?chat=${chatId}` : "/chats");
	}

	return (
		// Columns with a minimum width of 0: otherwise they grow with long names and texts, and the
		// list scrolls sideways instead of cutting them off with "…"
		<div className="grid h-[calc(100svh-5.625rem-2em)] grid-cols-1 overflow-hidden rounded-xl border md:grid-cols-[minmax(16rem,20rem)_minmax(0,1fr)]">
			<aside
				aria-label={t("chats.yours")}
				className={cn(
					"flex min-h-0 flex-col md:border-r",
					selectedChatId && "hidden md:flex",
				)}
			>
				<h1
					ref={headingRef}
					tabIndex={-1}
					className="border-b px-4 py-3 text-sm font-semibold outline-none"
				>
					{t("chats.title")}
				</h1>
				<div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
					<ChatList
						chats={chats}
						error={error?.message ?? null}
						selectedChatId={selectedChatId}
						onSelect={selectChat}
						onRetry={() => void refetch()}
					/>
				</div>
			</aside>
			<div className={cn("min-h-0", !selectedChatId && "hidden md:block")}>
				{selectedChatId ? (
					<ChatConversation
						key={selectedChatId}
						chatId={selectedChatId}
						currentUserId={currentUserId}
						onBack={() => selectChat(null)}
						onDeleted={() => selectChat(null)}
					/>
				) : (
					chats &&
					chats.length > 0 && (
						<Empty className="h-full">
							<EmptyHeader>
								<EmptyMedia variant="icon">
									<MessagesSquareIcon />
								</EmptyMedia>
								<EmptyTitle>{t("chats.selectChat")}</EmptyTitle>
							</EmptyHeader>
						</Empty>
					)
				)}
			</div>
		</div>
	);
}
