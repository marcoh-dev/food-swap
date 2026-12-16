import type { ChatMessage } from "@food-swap/shared/types";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react-native";

import { ChatMessages } from "@/components/ChatMessages";

const ME = "user-me";
const OTHER = "user-other";

let messageCount = 0;

function message(senderId: string): ChatMessage {
	messageCount += 1;
	return {
		id: `message-${messageCount}`,
		chatId: "chat-1",
		senderId,
		content: `Nachricht ${messageCount}`,
		createdAt: new Date(Date.UTC(2026, 10, 20, 12, messageCount)).toISOString(),
	};
}

const onAtNewestChange = jest.fn();

async function renderMessages(messages: ChatMessage[]) {
	const element = (list: ChatMessage[]) => (
		<ChatMessages
			messages={list}
			currentUserId={ME}
			otherName="Anna"
			today="2026-11-20"
			onAtNewestChange={onAtNewestChange}
		/>
	);
	const result = await render(element(messages));
	return { rerender: (next: ChatMessage[]) => result.rerender(element(next)) };
}

// The list is inverted: an offset of 0 is the newest message
async function scrollTo(y: number) {
	await fireEvent.scroll(screen.getByTestId("chat-messages"), {
		nativeEvent: { contentOffset: { y } },
	});
}

const newMessageButton = () => screen.queryByRole("button", { name: /Neue Nachricht/ });

beforeEach(() => {
	jest.clearAllMocks();
});

describe("ChatMessages", () => {
	it("shows the button when the other person writes while the user is scrolled up", async () => {
		const older = [message(OTHER), message(ME)];
		const view = await renderMessages(older);

		await scrollTo(500);
		expect(onAtNewestChange).toHaveBeenLastCalledWith(false);
		expect(newMessageButton()).not.toBeOnTheScreen();

		await view.rerender([...older, message(OTHER)]);

		expect(newMessageButton()).toBeOnTheScreen();
	});

	it("doesn't show it for own messages", async () => {
		const older = [message(OTHER)];
		const view = await renderMessages(older);

		await scrollTo(500);
		await view.rerender([...older, message(ME)]);

		expect(newMessageButton()).not.toBeOnTheScreen();
	});

	it("doesn't show it at the newest message", async () => {
		const older = [message(OTHER)];
		const view = await renderMessages(older);

		await view.rerender([...older, message(OTHER)]);

		expect(newMessageButton()).not.toBeOnTheScreen();
	});

	it("hides it after scrolling back to the newest message", async () => {
		const older = [message(OTHER)];
		const view = await renderMessages(older);
		await scrollTo(500);
		await view.rerender([...older, message(OTHER)]);

		await scrollTo(0);

		expect(onAtNewestChange).toHaveBeenLastCalledWith(true);
		expect(newMessageButton()).not.toBeOnTheScreen();
	});
});
