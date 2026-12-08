import type { ListingFormValues } from "@food-swap/shared/schemas/listing";
import type { ToastKey } from "@food-swap/shared/toasts";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { QueryClient, QueryClientProvider, type UseMutationResult } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import type { ReactNode } from "react";

import { logoutEverywhere, register } from "@/api/auth";
import { createListing, deleteListing, updateListing } from "@/api/listings";
import { deleteUser, updateUser } from "@/api/users";
import { useCreateListing } from "@/hooks/useCreateListing";
import { useDeleteAccount } from "@/hooks/useDeleteAccount";
import { useDeleteListing } from "@/hooks/useDeleteListing";
import { useLogOut } from "@/hooks/useLogOut";
import { useLogoutEverywhere } from "@/hooks/useLogoutEverywhere";
import { useRegister } from "@/hooks/useRegister";
import { useUpdateListing } from "@/hooks/useUpdateListing";
import { useUpdateProfile } from "@/hooks/useUpdateProfile";
import { showToast } from "@/lib/toast";
import { createTestListing } from "@/test/fixtures";

// Every call succeeds unless a test lets the next one fail
const mockLogIn = jest.fn(() => Promise.resolve());
const mockLogOut = jest.fn(() => Promise.resolve());

jest.mock("@/api/auth", () => ({
	...jest.requireActual<object>("@/api/auth"),
	logoutEverywhere: jest.fn(() => Promise.resolve()),
	register: jest.fn(() => Promise.resolve()),
}));
jest.mock("@/api/listings", () => ({
	...jest.requireActual<object>("@/api/listings"),
	createListing: jest.fn(() => Promise.resolve()),
	deleteListing: jest.fn(() => Promise.resolve()),
	updateListing: jest.fn(),
}));
jest.mock("@/api/users", () => ({
	...jest.requireActual<object>("@/api/users"),
	deleteUser: jest.fn(() => Promise.resolve()),
	updateUser: jest.fn(() => Promise.resolve()),
}));
jest.mock("@/components/AuthProvider", () => ({
	useAuth: () => ({ logIn: mockLogIn, logOut: mockLogOut }),
}));
jest.mock("@/lib/pushNotifications", () => ({ askForPushPermission: jest.fn() }));
jest.mock("@/lib/toast", () => ({ showToast: jest.fn() }));

const LISTING: ListingFormValues = {
	title: "Tomaten",
	description: "Aus dem Garten",
	placeId: "place-1",
	categoryId: "category-1",
	type: "giveaway",
	tagIds: [],
	endDate: "2026-12-31",
};

const OFFLINE = new Error("offline");

// What the tests read from a finished mutation
type Outcome = { current: { isSuccess: boolean; isError: boolean } };

type Case = {
	hook: string;
	toast: ToastKey;
	// Lets the next call of the mutation's function fail
	fail: () => void;
	// Renders the hook and starts its mutation
	run: () => Promise<Outcome>;
};

function wrapper({ children }: { children: ReactNode }) {
	// No cleanup timers (gcTime), so Jest can exit after the tests
	const queryClient = new QueryClient({
		defaultOptions: { queries: { gcTime: Infinity }, mutations: { gcTime: Infinity } },
	});
	return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

async function runMutation<Variables>(
	useHook: () => UseMutationResult<unknown, Error, Variables>,
	variables: Variables,
): Promise<Outcome> {
	const { result } = await renderHook(useHook, { wrapper });
	await act(() => result.current.mutate(variables));
	await waitFor(() => expect(result.current.isSuccess || result.current.isError).toBe(true));
	return result;
}

const cases: Case[] = [
	{
		hook: "useRegister",
		toast: "registered",
		fail: () => jest.mocked(register).mockRejectedValueOnce(OFFLINE),
		run: () => runMutation(useRegister, { username: "anna", password: "geheim123" }),
	},
	{
		hook: "useLogOut",
		toast: "logged-out",
		fail: () => mockLogOut.mockRejectedValueOnce(OFFLINE),
		run: () => runMutation(useLogOut, undefined),
	},
	{
		hook: "useLogoutEverywhere",
		toast: "logged-out-everywhere",
		fail: () => jest.mocked(logoutEverywhere).mockRejectedValueOnce(OFFLINE),
		run: () => runMutation(useLogoutEverywhere, undefined),
	},
	{
		hook: "useUpdateProfile",
		toast: "profile-saved",
		fail: () => jest.mocked(updateUser).mockRejectedValueOnce(OFFLINE),
		run: () => runMutation(() => useUpdateProfile("user-1"), { name: "Anna", placeId: null }),
	},
	{
		hook: "useDeleteAccount",
		toast: "user-deleted",
		fail: () => jest.mocked(deleteUser).mockRejectedValueOnce(OFFLINE),
		run: () => runMutation(useDeleteAccount, "user-1"),
	},
	{
		hook: "useCreateListing",
		toast: "listing-created",
		fail: () => jest.mocked(createListing).mockRejectedValueOnce(OFFLINE),
		run: () => runMutation(useCreateListing, { values: LISTING, photos: [] }),
	},
	{
		hook: "useUpdateListing",
		toast: "listing-saved",
		fail: () => jest.mocked(updateListing).mockRejectedValueOnce(OFFLINE),
		run: () =>
			runMutation(useUpdateListing, {
				id: "listing-1",
				values: LISTING,
				originalEndDate: LISTING.endDate,
				photos: [],
			}),
	},
	{
		hook: "useDeleteListing",
		toast: "listing-deleted",
		fail: () => jest.mocked(deleteListing).mockRejectedValueOnce(OFFLINE),
		run: () => runMutation(useDeleteListing, "listing-1"),
	},
];

beforeEach(() => {
	jest.clearAllMocks();
	// The saved listing goes into the cache, so the answer needs one
	jest.mocked(updateListing).mockResolvedValue(createTestListing());
});

describe.each(cases)("$hook", ({ toast, fail, run }) => {
	// The toast confirms the action once it worked
	it("shows its toast after success", async () => {
		const result = await run();
		expect(result.current.isSuccess).toBe(true);
		expect(showToast).toHaveBeenCalledWith(toast);
	});

	// Errors stay inline in the screens, so no toast
	it("shows no toast after an error", async () => {
		fail();
		const result = await run();
		expect(result.current.isError).toBe(true);
		expect(showToast).not.toHaveBeenCalled();
	});
});
