import type { User } from "@food-swap/shared/types";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { render, screen, userEvent } from "@testing-library/react-native";
import type { ReactNode } from "react";

import UserProfile from "@/app/users/[id]";
import { useUser } from "@/hooks/useUser";
import { HOME_ROUTE } from "@/lib/routes";

// A real UUID: the page checks the ID before loading
const USER_ID = "35ecf9dd-324a-4a9e-ba22-aed6a682b9a9";
let mockId = USER_ID;

const mockRouter = { dismissTo: jest.fn() };
// Stands for the backend's 404; the real error class isn't exported
const mockNotFoundError = new Error("Not found");

jest.mock("expo-router", () => ({
	useLocalSearchParams: () => ({ id: mockId }),
	useRouter: () => mockRouter,
}));
jest.mock("@/api/request", () => ({
	...jest.requireActual<object>("@/api/request"),
	isNotFoundError: (error: unknown) => error === mockNotFoundError,
}));
jest.mock("@/hooks/useUser", () => ({ useUser: jest.fn() }));
// Stub: the list loads its own data; this test is about what the page hands it
jest.mock("@/components/listings/ListingsList", () => {
	const { Text, View } = jest.requireActual<typeof import("react-native")>("react-native");
	return {
		ListingsList: ({
			userId,
			header,
			title,
			emptyText,
		}: {
			userId: string;
			header: ReactNode;
			title?: string;
			emptyText: string;
		}) => (
			<View>
				{header}
				<Text>{title}</Text>
				<Text>{emptyText}</Text>
				<Text>Listings of {userId}</Text>
			</View>
		),
	};
});

const jana: User = {
	id: USER_ID,
	username: "jana",
	name: "Jana",
	createdAt: "2025-03-01T10:00:00Z",
};

function mockUser(result: Partial<Record<keyof ReturnType<typeof useUser>, unknown>>) {
	jest.mocked(useUser).mockReturnValue({
		data: undefined,
		error: null,
		isError: false,
		isFetching: false,
		isPending: false,
		refetch: jest.fn(),
		...result,
	} as unknown as ReturnType<typeof useUser>);
}

beforeEach(() => {
	jest.clearAllMocks();
	mockId = USER_ID;
});

describe("UserProfile", () => {
	it("shows the person's name and their listings", async () => {
		mockUser({ data: jana });
		await render(<UserProfile />);

		expect(screen.getAllByText("Jana").length).toBeGreaterThan(0);
		expect(screen.getByText("Angebote von Jana")).toBeOnTheScreen();
		expect(screen.getByText("Diese Person hat gerade keine Angebote.")).toBeOnTheScreen();
		expect(screen.getByText(`Listings of ${USER_ID}`)).toBeOnTheScreen();
	});

	it("shows the username when the person has no name", async () => {
		mockUser({ data: { ...jana, name: null } });
		await render(<UserProfile />);

		expect(screen.getByText("Angebote von jana")).toBeOnTheScreen();
	});

	it("shows not found without loading for an invalid ID", async () => {
		mockId = "nope";
		mockUser({});
		await render(<UserProfile />);

		expect(screen.getByText("Profil nicht gefunden")).toBeOnTheScreen();
		expect(useUser).toHaveBeenLastCalledWith(undefined);
	});

	it("shows not found when the person doesn't exist and goes home from there", async () => {
		mockUser({ error: mockNotFoundError, isError: true });
		const user = userEvent.setup();
		await render(<UserProfile />);

		expect(screen.getByText("Profil nicht gefunden")).toBeOnTheScreen();

		await user.press(screen.getByRole("button", { name: "Zu den Angeboten" }));
		expect(mockRouter.dismissTo).toHaveBeenCalledWith(HOME_ROUTE);
	});

	it("shows an error with a retry when the profile can't be loaded", async () => {
		const refetch = jest.fn();
		mockUser({ error: new Error("Server error"), isError: true, refetch });
		const user = userEvent.setup();
		await render(<UserProfile />);

		expect(screen.getByText("Das Profil konnte nicht geladen werden.")).toBeOnTheScreen();

		await user.press(screen.getByRole("button", { name: "Erneut versuchen" }));
		expect(refetch).toHaveBeenCalled();
	});
});
