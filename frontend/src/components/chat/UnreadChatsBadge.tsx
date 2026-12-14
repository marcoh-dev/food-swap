"use client";

import { cn } from "cn";
import { useT } from "next-i18next/client";

import { Badge } from "@/components/ui/badge";
import { useUnreadChatsCount } from "@/lib/chatQueries";

export function formatUnreadCount(count: number): string {
	return count > 9 ? "9+" : String(count);
}

export function UnreadChatsBadge({ className }: { className?: string }) {
	const { t } = useT();
	const { data: unreadCount = 0 } = useUnreadChatsCount();

	if (unreadCount === 0) return null;

	return (
		<Badge className={cn("min-w-5 px-1", className)}>
			<span aria-hidden="true">{formatUnreadCount(unreadCount)}</span>
			<span className="sr-only">{t("chats.unreadCount", { count: unreadCount })}</span>
		</Badge>
	);
}
