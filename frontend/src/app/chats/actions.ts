"use server";

import { t } from "@food-swap/shared/i18n";
import type { ChatDetail, ChatListItem, ChatMessage } from "@food-swap/shared/types";
import { z } from "zod";

import {
	ApiError,
	deleteChat,
	getChat,
	getChats,
	getSocketTicket,
	getUnreadChatsCount,
	markChatRead,
	replyToChat,
	startChat,
} from "@/lib/chats.service";
import type { ActionResult } from "@/lib/types/common.types";

// The backend's texts for 400, 403 and 404 are written for users; other errors get the action's fallback
function chatErrorMessage(error: unknown, fallback: string): string {
	if (error instanceof ApiError) {
		if (error.status === 401) {
			return t("chats.errors.sessionExpired");
		}

		if ([400, 403, 404].includes(error.status)) {
			return error.message;
		}
	}
	return fallback;
}

export async function getChatsAction(): Promise<ActionResult<ChatListItem[]>> {
	try {
		return { data: await getChats() };
	} catch (error) {
		return {
			error: chatErrorMessage(error, t("chats.errors.loadList")),
		};
	}
}

export async function getUnreadChatsCountAction(): Promise<ActionResult<number>> {
	try {
		return { data: await getUnreadChatsCount() };
	} catch (error) {
		return {
			error: chatErrorMessage(error, t("chats.errors.loadUnread")),
		};
	}
}

/** Loads one chat; `null` means it doesn't exist (an invalid ID or the backend's 404). */
export async function getChatAction(chatId: string): Promise<ActionResult<ChatDetail | null>> {
	// The chat id comes from the URL; the backend would answer an invalid one with an English 400
	if (!z.uuid().safeParse(chatId).success) return { data: null };

	try {
		return { data: await getChat(chatId) };
	} catch (error) {
		if (error instanceof ApiError && error.status === 404) return { data: null };
		return {
			error: chatErrorMessage(error, t("chats.errors.load")),
		};
	}
}

export async function startChatAction(
	listingId: string,
	content: string,
): Promise<ActionResult<ChatMessage>> {
	try {
		return { data: await startChat(listingId, content) };
	} catch (error) {
		return {
			error: chatErrorMessage(error, t("chats.errors.send")),
		};
	}
}

export async function replyToChatAction(
	chatId: string,
	content: string,
): Promise<ActionResult<ChatMessage>> {
	try {
		return { data: await replyToChat(chatId, content) };
	} catch (error) {
		return {
			error: chatErrorMessage(error, t("chats.errors.send")),
		};
	}
}

export async function markChatReadAction(chatId: string): Promise<ActionResult<null>> {
	try {
		await markChatRead(chatId);
		return { data: null };
	} catch (error) {
		return {
			error: chatErrorMessage(error, t("chats.errors.markRead")),
		};
	}
}

export async function deleteChatAction(chatId: string): Promise<ActionResult<null>> {
	try {
		await deleteChat(chatId);
		return { data: null };
	} catch (error) {
		return {
			error: chatErrorMessage(error, t("chats.errors.delete")),
		};
	}
}

export async function getSocketTicketAction(): Promise<ActionResult<string>> {
	try {
		return { data: await getSocketTicket() };
	} catch (error) {
		return {
			error: chatErrorMessage(error, t("chats.errors.connect")),
		};
	}
}
