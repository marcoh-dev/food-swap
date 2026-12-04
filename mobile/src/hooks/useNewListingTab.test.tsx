import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { renderHook } from "@testing-library/react-native";

import { useNewListingTab } from "@/hooks/useNewListingTab";

let mockPathname = "/listings";
const mockRouter = { push: jest.fn(), navigate: jest.fn() };

jest.mock("expo-router", () => ({
	usePathname: () => mockPathname,
	useRouter: () => mockRouter,
}));
jest.mock("@/lib/tabSnapshot", () => ({
	cancelTabSnapshot: jest.fn(),
	scheduleTabSnapshot: jest.fn(),
	setTabSnapshotsEnabled: jest.fn(),
}));

async function renderAt(pathname: string) {
	mockPathname = pathname;
	const result = await renderHook(() => useNewListingTab(true));
	return async (next: string) => {
		mockPathname = next;
		await result.rerender(undefined);
	};
}

beforeEach(() => {
	jest.clearAllMocks();
});

describe("useNewListingTab", () => {
	it("opens the form when the Neu tab is selected", async () => {
		const navigateTo = await renderAt("/listings");

		await navigateTo("/new");

		expect(mockRouter.push).toHaveBeenCalledWith("/listings/new");
	});

	it("goes back to the previous tab once the form closes", async () => {
		const navigateTo = await renderAt("/chats");

		await navigateTo("/new");
		await navigateTo("/listings/new");
		await navigateTo("/new");

		expect(mockRouter.navigate).toHaveBeenCalledWith("/chats");
	});

	it("goes back to the previous tab after the new listing closes", async () => {
		const navigateTo = await renderAt("/me");

		await navigateTo("/new");
		await navigateTo("/listings/new");
		await navigateTo("/listings/listing-1");
		await navigateTo("/new");

		expect(mockRouter.navigate).toHaveBeenCalledWith("/me");
	});

	it("opens the form again after the form led straight to a tab", async () => {
		const navigateTo = await renderAt("/listings");

		await navigateTo("/new");
		await navigateTo("/listings/new");
		await navigateTo("/chats");
		await navigateTo("/new");

		expect(mockRouter.push).toHaveBeenCalledTimes(2);
		expect(mockRouter.navigate).not.toHaveBeenCalled();
	});

	it("goes back to the Angebote tab when a link opened Neu", async () => {
		const navigateTo = await renderAt("/new");

		await navigateTo("/listings/new");
		await navigateTo("/new");

		expect(mockRouter.navigate).toHaveBeenCalledWith("/listings");
	});
});
