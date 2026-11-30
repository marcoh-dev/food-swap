import type { ChatMessage, ListingChatStatus } from "@food-swap/shared/types";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { onlineManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, userEvent } from "@testing-library/react-native";
import type { ReactNode } from "react";

import { fetchListingChat, startChat } from "@/api/chats";
import { ListingChatCard } from "@/components/ListingChatCard";
import { clearChatDrafts } from "@/lib/chatDrafts";

const mockRouter = { dismissTo: jest.fn(), push: jest.fn() };

jest.mock("expo-router", () => ({ useRouter: () => mockRouter }));
jest.mock("@/api/chats", () => ({
	...jest.requireActual<object>("@/api/chats"),
	fetchListingChat: jest.fn(),
	startChat: jest.fn(),
}));
jest.mock("@/lib/pushNotifications", () => ({ askForPushPermission: jest.fn() }));

const sentMessage: ChatMessage = {
	id: "message-1",
	chatId: "chat-1",
	senderId: "user-me",
	content: "Sind die Äpfel noch da?",
	createdAt: "2026-11-20T12:00:00.000Z",
};

function setStatus(status: ListingChatStatus) {
	jest.mocked(fetchListingChat).mockResolvedValue(status);
}

async function renderCard() {
	// No cleanup timers (gcTime), so Jest can exit after the tests
	const queryClient = new QueryClient({
		defaultOptions: {
			queries: { retry: false, gcTime: Infinity },
			mutations: { gcTime: Infinity },
		},
	});
	const wrapper = ({ children }: { children: ReactNode }) => (
		<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
	);
	return render(<ListingChatCard listingId="listing-1" ownerName="Anna" />, { wrapper });
}

const messageField = () => screen.getByLabelText("Nachricht");
const sendButton = () => screen.getByRole("button", { name: "Senden" });

beforeEach(() => {
	jest.clearAllMocks();
	clearChatDrafts();
	onlineManager.setOnline(true);
	jest.mocked(startChat).mockResolvedValue(sentMessage);
});

describe("ListingChatCard", () => {
	it("sends the first message about a listing", async () => {
		setStatus({ chatId: null, hidden: false });
		const user = userEvent.setup();
		await renderCard();

		expect(
			await screen.findByText("Frag nach dem Angebot oder vereinbare die Übergabe."),
		).toBeOnTheScreen();
		expect(sendButton()).toBeDisabled();

		await user.type(messageField(), "Sind die Äpfel noch da?");
		await user.press(sendButton());

		expect(startChat).toHaveBeenCalledWith("listing-1", "Sind die Äpfel noch da?");
		expect(await screen.findByText("Nachricht gesendet.")).toBeOnTheScreen();
	});

	it("links to an existing chat", async () => {
		setStatus({ chatId: "chat-1", hidden: false });
		const user = userEvent.setup();
		await renderCard();

		expect(await screen.findByText("Chat mit Anna")).toBeOnTheScreen();
		await user.press(screen.getByRole("button", { name: "Zum Chat" }));

		expect(mockRouter.dismissTo).toHaveBeenCalledWith("/chats");
		expect(mockRouter.push).toHaveBeenCalledWith("/chats/chat-1");
	});

	it("offers to continue a chat the user deleted earlier", async () => {
		setStatus({ chatId: "chat-1", hidden: true });
		await renderCard();

		expect(await screen.findByText("Setze deinen früheren Chat fort.")).toBeOnTheScreen();
		expect(screen.queryByRole("button", { name: "Zum Chat" })).not.toBeOnTheScreen();
	});

	it("still offers a new chat when the status couldn't be loaded", async () => {
		jest.mocked(fetchListingChat).mockRejectedValue(new Error("server error"));
		await renderCard();

		expect(await screen.findByText("Nachricht an Anna")).toBeOnTheScreen();
		expect(messageField()).toBeOnTheScreen();
	});

	it("shows an error when sending failed, until the text changes", async () => {
		setStatus({ chatId: null, hidden: false });
		jest.mocked(startChat).mockRejectedValue(new Error("server error"));
		const user = userEvent.setup();
		await renderCard();

		await user.type(await screen.findByLabelText("Nachricht"), "Hallo");
		await user.press(sendButton());

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Die Nachricht konnte nicht gesendet werden. Versuche es nochmal.",
		);
		expect(messageField()).toHaveDisplayValue("Hallo");

		await user.type(messageField(), "!");
		expect(screen.queryByRole("alert")).not.toBeOnTheScreen();
	});

	it("can't send while offline", async () => {
		setStatus({ chatId: null, hidden: false });
		const user = userEvent.setup();
		await renderCard();
		await user.type(await screen.findByLabelText("Nachricht"), "Hallo");

		await act(() => onlineManager.setOnline(false));

		expect(sendButton()).toBeDisabled();
	});

	it("keeps an unsent message when the listing is opened again", async () => {
		setStatus({ chatId: null, hidden: false });
		const user = userEvent.setup();
		const { unmount } = await renderCard();
		await user.type(await screen.findByLabelText("Nachricht"), "Hallo");
		await unmount();

		await renderCard();

		expect(await screen.findByLabelText("Nachricht")).toHaveDisplayValue("Hallo");
	});
});
