import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { render } from "@testing-library/react-native";
import {
	addNotificationResponseReceivedListener,
	clearLastNotificationResponse,
	getLastNotificationResponse,
	type NotificationResponse,
} from "expo-notifications";
import { router } from "expo-router";

import { NotificationTapHandler } from "@/components/NotificationTapHandler";

let mockPathname = "/";

jest.mock("expo-router", () => ({
	router: { push: jest.fn() },
	usePathname: () => mockPathname,
}));
jest.mock("expo-notifications", () => ({
	addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
	clearLastNotificationResponse: jest.fn(),
	getLastNotificationResponse: jest.fn(() => null),
}));

function response(identifier: string, data: Record<string, unknown>) {
	return {
		notification: { request: { identifier, content: { data } } },
	} as unknown as NotificationResponse;
}

// What Android reports when the user taps a notification while the app runs
function tap(notification: NotificationResponse) {
	const listener = jest.mocked(addNotificationResponseReceivedListener).mock.calls.at(-1)?.[0];
	listener?.(notification);
}

function openedChats() {
	return jest.mocked(router.push).mock.calls.map(([href]) => href);
}

async function renderAt(pathname: string) {
	mockPathname = pathname;
	const result = await render(<NotificationTapHandler />);
	return {
		async navigateTo(next: string) {
			mockPathname = next;
			await result.rerender(<NotificationTapHandler />);
		},
	};
}

beforeEach(() => {
	jest.clearAllMocks();
});

describe("NotificationTapHandler", () => {
	it("opens the chat of a tapped notification", async () => {
		await renderAt("/listings");

		tap(response("notification-1", { chatId: "chat-1" }));

		expect(openedChats()).toEqual([{ pathname: "/chats/[id]", params: { id: "chat-1" } }]);
	});

	it("handles each notification only once", async () => {
		await renderAt("/listings");
		const notification = response("notification-1", { chatId: "chat-1" });

		tap(notification);
		tap(notification);

		expect(openedChats()).toHaveLength(1);
	});

	it("doesn't open a chat that is already open", async () => {
		await renderAt("/chats/chat-1");

		tap(response("notification-1", { chatId: "chat-1" }));

		expect(router.push).not.toHaveBeenCalled();
	});

	it("ignores notifications without a chat", async () => {
		await renderAt("/listings");

		tap(response("notification-1", {}));

		expect(router.push).not.toHaveBeenCalled();
	});

	it("opens the chat of the tap that started the app once the first tab is shown", async () => {
		const launch = response("notification-1", { chatId: "chat-1" });
		jest.mocked(getLastNotificationResponse).mockReturnValueOnce(launch);

		const app = await renderAt("/");
		// Android may report the same tap through the listener too
		tap(launch);
		expect(router.push).not.toHaveBeenCalled();

		await app.navigateTo("/listings");

		expect(openedChats()).toEqual([{ pathname: "/chats/[id]", params: { id: "chat-1" } }]);
		// So reloading the app doesn't open it again
		expect(clearLastNotificationResponse).toHaveBeenCalled();
	});
});
