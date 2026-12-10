import { beforeAll, beforeEach, describe, expect, it, jest } from "@jest/globals";
import {
	AndroidImportance,
	getExpoPushTokenAsync,
	getNotificationChannelAsync,
	getPermissionsAsync,
	type NotificationChannel,
	type NotificationPermissionsStatus,
	requestPermissionsAsync,
} from "expo-notifications";
import { Alert, type AlertButton, Linking, Platform } from "react-native";

import { deletePushToken, savePushToken } from "@/api/push";

// In-memory SecureStore and kv-store, sharing one map
const mockStore = new Map<string, string>();

jest.mock("expo-secure-store", () => ({
	getItemAsync: (key: string) => Promise.resolve(mockStore.get(key) ?? null),
	setItemAsync: (key: string, value: string) => Promise.resolve(void mockStore.set(key, value)),
	deleteItemAsync: (key: string) => Promise.resolve(void mockStore.delete(key)),
}));
jest.mock("expo-sqlite/kv-store", () => ({
	__esModule: true,
	default: {
		getItem: (key: string) => Promise.resolve(mockStore.get(key) ?? null),
		setItem: (key: string, value: string) => Promise.resolve(void mockStore.set(key, value)),
	},
}));
jest.mock("expo", () => ({ isRunningInExpoGo: () => false }));
jest.mock("expo-constants", () => ({
	__esModule: true,
	default: { expoConfig: { extra: { eas: { projectId: "project-1" } } } },
}));
jest.mock("expo-notifications", () => ({
	AndroidImportance: { NONE: 0, HIGH: 4 },
	getExpoPushTokenAsync: jest.fn(),
	getNotificationChannelAsync: jest.fn(),
	getPermissionsAsync: jest.fn(),
	requestPermissionsAsync: jest.fn(),
	setNotificationChannelAsync: jest.fn(),
	setNotificationHandler: jest.fn(),
}));
jest.mock("@/api/push", () => ({ deletePushToken: jest.fn(), savePushToken: jest.fn() }));

const TOKEN = "ExponentPushToken[device-1]";

type PushModule = typeof import("@/lib/pushNotifications");

// Loads the module after the test set the platform; its imports still get the mocks above
function loadPush() {
	return jest.requireActual<PushModule>("@/lib/pushNotifications");
}

let push: PushModule;

// Push is only offered on Android, which the module checks once when it's loaded
beforeAll(() => {
	Platform.OS = "android";
	push = loadPush();
});

function permission(granted: boolean, canAskAgain = true) {
	return { granted, canAskAgain } as NotificationPermissionsStatus;
}

function setPermission(granted: boolean, canAskAgain = true) {
	jest.mocked(getPermissionsAsync).mockResolvedValue(permission(granted, canAskAgain));
}

// Answers the app's own question before the system dialog with the given button
function answerExplanation(buttonText: "Aktivieren" | "Später") {
	jest.spyOn(Alert, "alert").mockImplementation((_title, _message, buttons?: AlertButton[]) => {
		buttons?.find(({ text }) => text === buttonText)?.onPress?.();
	});
}

beforeEach(() => {
	jest.clearAllMocks();
	jest.restoreAllMocks();
	mockStore.clear();
	jest.spyOn(console, "warn").mockImplementation(() => {});
	jest.mocked(getExpoPushTokenAsync).mockResolvedValue({ type: "expo", data: TOKEN });
	jest.mocked(savePushToken).mockResolvedValue();
	jest.mocked(deletePushToken).mockResolvedValue();
});

describe("askForPushPermission", () => {
	it("explains first, then asks the system and saves the token", async () => {
		setPermission(false);
		answerExplanation("Aktivieren");
		jest.mocked(requestPermissionsAsync).mockImplementation(async () => {
			setPermission(true);
			return permission(true);
		});

		await push.askForPushPermission("message");

		expect(Alert.alert).toHaveBeenCalledTimes(1);
		expect(requestPermissionsAsync).toHaveBeenCalledTimes(1);
		expect(getExpoPushTokenAsync).toHaveBeenCalledWith({ projectId: "project-1" });
		expect(savePushToken).toHaveBeenCalledWith(TOKEN);
	});

	it("asks only once in total", async () => {
		setPermission(false);
		answerExplanation("Aktivieren");
		jest.mocked(requestPermissionsAsync).mockResolvedValue(permission(false));

		await push.askForPushPermission("message");
		await push.askForPushPermission("message");

		expect(Alert.alert).toHaveBeenCalledTimes(1);
		expect(requestPermissionsAsync).toHaveBeenCalledTimes(1);
	});

	it("doesn't show the system dialog after 'Später', and doesn't ask again", async () => {
		setPermission(false);
		answerExplanation("Später");

		await push.askForPushPermission("message");
		await push.askForPushPermission("message");

		expect(Alert.alert).toHaveBeenCalledTimes(1);
		expect(requestPermissionsAsync).not.toHaveBeenCalled();
	});

	it("explains with the listing text after creating a listing, and still asks only once", async () => {
		setPermission(false);
		answerExplanation("Später");

		await push.askForPushPermission("listing");
		await push.askForPushPermission("message");

		expect(Alert.alert).toHaveBeenCalledTimes(1);
		expect(jest.mocked(Alert.alert).mock.calls[0]?.[1]).toContain("zu deinem Angebot");
	});

	it("doesn't ask when notifications are already allowed or Android can't ask anymore", async () => {
		jest.spyOn(Alert, "alert");

		setPermission(true);
		await push.askForPushPermission("message");
		setPermission(false, false);
		await push.askForPushPermission("message");

		expect(Alert.alert).not.toHaveBeenCalled();
	});
});

describe("syncPushToken", () => {
	it("saves the token when notifications are allowed", async () => {
		setPermission(true);

		await push.syncPushToken();

		expect(savePushToken).toHaveBeenCalledWith(TOKEN);
		expect(deletePushToken).not.toHaveBeenCalled();
	});

	it("removes the saved token when notifications were turned off", async () => {
		setPermission(true);
		await push.syncPushToken();

		setPermission(false);
		await push.syncPushToken();

		expect(deletePushToken).toHaveBeenCalledWith(TOKEN);
	});

	it("doesn't remove anything when no token was saved", async () => {
		setPermission(false);

		await push.syncPushToken();

		expect(deletePushToken).not.toHaveBeenCalled();
	});

	it("only logs an error, so the app works without push", async () => {
		setPermission(true);
		jest.mocked(savePushToken).mockRejectedValue(new Error("offline"));

		await expect(push.syncPushToken()).resolves.toBeUndefined();
		expect(console.warn).toHaveBeenCalled();
	});
});

describe("unregisterFromPush", () => {
	it("keeps the token for the next try when removing it failed", async () => {
		setPermission(true);
		await push.syncPushToken();
		jest.mocked(deletePushToken).mockRejectedValueOnce(new Error("offline"));

		await push.unregisterFromPush();
		await push.unregisterFromPush();

		expect(deletePushToken).toHaveBeenCalledTimes(2);
	});

	it("forgets the token once it's removed", async () => {
		setPermission(true);
		await push.syncPushToken();

		await push.unregisterFromPush();
		await push.unregisterFromPush();

		expect(deletePushToken).toHaveBeenCalledTimes(1);
	});
});

describe("notificationsAllowed", () => {
	function setChannelImportance(importance: AndroidImportance) {
		jest.mocked(getNotificationChannelAsync).mockResolvedValue({
			importance,
		} as NotificationChannel);
	}

	it("is true when notifications and the chat channel are on", async () => {
		setPermission(true);
		setChannelImportance(AndroidImportance.HIGH);

		expect(await push.notificationsAllowed()).toBe(true);
	});

	it("is false when only the chat channel is turned off", async () => {
		setPermission(true);
		setChannelImportance(AndroidImportance.NONE);

		expect(await push.notificationsAllowed()).toBe(false);
	});

	it("is false without the permission", async () => {
		setPermission(false);

		expect(await push.notificationsAllowed()).toBe(false);
	});
});

describe("changeNotificationSettings", () => {
	it("shows the system dialog without an explanation while Android can still ask", async () => {
		setPermission(false);
		jest.spyOn(Alert, "alert");
		jest.mocked(requestPermissionsAsync).mockResolvedValue(permission(false));

		await push.changeNotificationSettings();
		await push.askForPushPermission("message");

		expect(requestPermissionsAsync).toHaveBeenCalledTimes(1);
		// Counts as asked, so sending a message doesn't ask again
		expect(Alert.alert).not.toHaveBeenCalled();
	});

	it("opens the system settings otherwise", async () => {
		setPermission(true);
		const sendIntent = jest.spyOn(Linking, "sendIntent").mockResolvedValue();

		await push.changeNotificationSettings();

		expect(sendIntent).toHaveBeenCalledWith(
			"android.settings.APP_NOTIFICATION_SETTINGS",
			expect.any(Array),
		);
		expect(requestPermissionsAsync).not.toHaveBeenCalled();
	});
});

describe("without push support", () => {
	it("does nothing on iOS", async () => {
		let ios: PushModule | undefined;
		let notifications: typeof import("expo-notifications") | undefined;
		// Fresh modules, so React Native's platform is iOS again (the test default)
		jest.isolateModules(() => {
			notifications = jest.requireMock("expo-notifications");
			ios = loadPush();
		});

		await ios?.askForPushPermission("message");
		await ios?.syncPushToken();

		expect(ios?.PUSH_SUPPORTED).toBe(false);
		expect(notifications?.getPermissionsAsync).not.toHaveBeenCalled();
	});
});
