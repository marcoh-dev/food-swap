import { beforeEach, describe, expect, it, vi } from "vitest";

import { loginAction, registerAction, updateListingStatusAction } from "@/app/actions";
import { loginUser, registerUser } from "@/lib/auth.service";
import { updateListingStatus } from "@/lib/listings.service";
import { getCurrentUser } from "@/lib/users.service";

// The services read the backend address when imported; the backend itself is mocked
vi.mock("@/env", () => ({ env: { NEXT_PUBLIC_FOODSWAP_API_URL: "http://localhost:3000" } }));
vi.mock("@/lib/auth.service", () => ({
	loginUser: vi.fn(),
	logoutEverywhere: vi.fn(),
	registerUser: vi.fn(),
	revokeRefreshToken: vi.fn(),
}));
vi.mock("@/lib/listings.service", async (importOriginal) => ({
	...(await importOriginal()),
	updateListingStatus: vi.fn(),
}));
vi.mock("@/lib/users.service", async (importOriginal) => ({
	...(await importOriginal()),
	getCurrentUser: vi.fn(),
}));

const values = { username: "tomate", password: "Tomate123!" };
const noTokens = { access_token: "", refresh_token: "" };

beforeEach(() => {
	vi.clearAllMocks();
	// The actions log backend errors
	vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("loginAction", () => {
	it("says the username or password is wrong", async () => {
		vi.mocked(loginUser).mockResolvedValueOnce({ ...noTokens, statusCode: 401 });

		expect(await loginAction(values)).toEqual({
			error: "Anmeldung fehlgeschlagen. Benutzername oder Passwort ist falsch.",
		});
	});

	it("asks to wait after too many attempts", async () => {
		vi.mocked(loginUser).mockResolvedValueOnce({ ...noTokens, statusCode: 429 });

		expect(await loginAction(values)).toEqual({
			error: "Zu viele Anmeldeversuche. Bitte warte ein paar Minuten und versuche es dann erneut.",
		});
	});

	it("shows a server error for other errors", async () => {
		vi.mocked(loginUser).mockResolvedValueOnce({ ...noTokens, statusCode: 500 });

		expect(await loginAction(values)).toEqual({
			error: "Die Anmeldung hat nicht geklappt. Bitte versuche es später erneut.",
		});
	});

	it("shows a server error when the backend can't be reached", async () => {
		vi.mocked(loginUser).mockRejectedValueOnce(new TypeError("fetch failed"));

		expect(await loginAction(values)).toEqual({
			error: "Die Anmeldung hat nicht geklappt. Bitte versuche es später erneut.",
		});
	});
});

describe("registerAction", () => {
	it("marks a taken username at its field", async () => {
		vi.mocked(registerUser).mockResolvedValueOnce({ statusCode: 409 });

		expect(await registerAction(values)).toEqual({
			fieldErrors: { username: ["Dieser Benutzername ist nicht verfügbar."] },
		});
	});

	it("asks to try later after too many registrations", async () => {
		vi.mocked(registerUser).mockResolvedValueOnce({ statusCode: 429 });

		expect(await registerAction(values)).toEqual({
			error: "Zu viele Registrierungen von diesem Gerät. Bitte versuche es später erneut.",
		});
	});

	it("shows a server error for other errors", async () => {
		vi.mocked(registerUser).mockResolvedValueOnce({ statusCode: 500 });

		expect(await registerAction(values)).toEqual({
			error: "Die Registrierung hat nicht geklappt. Bitte versuche es später erneut.",
		});
	});

	it("shows a server error when the backend can't be reached", async () => {
		vi.mocked(registerUser).mockRejectedValueOnce(new TypeError("fetch failed"));

		expect(await registerAction(values)).toEqual({
			error: "Die Registrierung hat nicht geklappt. Bitte versuche es später erneut.",
		});
	});
});

describe("updateListingStatusAction", () => {
	it("shows its own text instead of the backend's when the change fails", async () => {
		vi.mocked(getCurrentUser).mockResolvedValueOnce({
			id: "user-1",
			username: "tomate",
			name: null,
		});
		vi.mocked(updateListingStatus).mockRejectedValueOnce(
			new Error(
				"updateListingStatus failed: 403 You are not allowed to modify this listing.",
			),
		);

		expect(await updateListingStatusAction("listing-1", "reserved")).toEqual({
			error: "Der Status konnte nicht geändert werden. Bitte versuche es später noch mal.",
		});
	});
});
