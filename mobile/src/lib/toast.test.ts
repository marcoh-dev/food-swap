import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { AccessibilityInfo, Platform } from "react-native";
import { toast } from "sonner-native";

import { showToast } from "@/lib/toast";

jest.mock("sonner-native", () => ({ toast: { success: jest.fn(), info: jest.fn() } }));

beforeEach(() => {
	jest.clearAllMocks();
	jest.spyOn(AccessibilityInfo, "announceForAccessibility").mockImplementation(() => undefined);
});

describe("showToast", () => {
	// Shared text and type, the key as id against duplicates
	it("shows the toast of the key", () => {
		showToast("profile-saved");
		expect(toast.success).toHaveBeenCalledWith("Profil gespeichert.", { id: "profile-saved" });
	});

	// Not every toast is a success
	it("uses the toast's type", () => {
		showToast("listing-deleted");
		expect(toast.info).toHaveBeenCalledWith("Angebot gelöscht.", { id: "listing-deleted" });
	});

	// iOS has no live regions, so the text is announced
	it("announces the text on iOS", () => {
		Platform.OS = "ios";
		showToast("logged-out");
		expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith(
			"Du wurdest abgemeldet.",
		);
	});

	// Android reads the toast itself, so announcing would read it twice
	it("doesn't announce on Android", () => {
		Platform.OS = "android";
		showToast("logged-out");
		expect(AccessibilityInfo.announceForAccessibility).not.toHaveBeenCalled();
	});
});
