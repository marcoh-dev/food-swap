import { afterEach, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import type { ReactNode } from "react";

import { useMapConsent } from "@/hooks/useMapConsent";

// In-memory kv-store
const mockStore = new Map<string, string>();

jest.mock("expo-sqlite/kv-store", () => ({
	__esModule: true,
	default: {
		getItem: (key: string) => Promise.resolve(mockStore.get(key) ?? null),
		setItem: (key: string, value: string) => Promise.resolve(void mockStore.set(key, value)),
	},
}));

let queryClient: QueryClient;

function wrapper({ children }: { children: ReactNode }) {
	return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

beforeEach(() => {
	mockStore.clear();
	queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
});

afterEach(() => {
	queryClient.clear();
});

describe("useMapConsent", () => {
	it("hasn't agreed at first", async () => {
		const { result } = await renderHook(() => useMapConsent(), { wrapper });

		await waitFor(() => expect(result.current.hasAgreed).toBe(false));
	});

	it("agrees and remembers it", async () => {
		const { result } = await renderHook(() => useMapConsent(), { wrapper });
		await waitFor(() => expect(result.current.hasAgreed).toBe(false));

		await act(() => result.current.agree());

		await waitFor(() => expect(result.current.hasAgreed).toBe(true));
		expect(mockStore.get("map_consent")).toBe("true");
	});

	it("knows the consent from before", async () => {
		mockStore.set("map_consent", "true");

		const { result } = await renderHook(() => useMapConsent(), { wrapper });

		await waitFor(() => expect(result.current.hasAgreed).toBe(true));
	});
});
