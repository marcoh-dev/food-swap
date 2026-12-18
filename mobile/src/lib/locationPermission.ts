import { getForegroundPermissionsAsync, requestForegroundPermissionsAsync } from "expo-location";
import { Linking } from "react-native";

/** Whether the app may use the location while it is in use. Only reads, never asks. */
export async function locationAllowed() {
	const { granted } = await getForegroundPermissionsAsync();
	return granted;
}

/**
 * For the location switch. The system decides: the app asks while it still can, otherwise it
 * opens the system settings, the only place to turn the permission off, or on again after
 * "don't ask again".
 */
export async function changeLocationSettings() {
	try {
		const { granted, canAskAgain } = await getForegroundPermissionsAsync();
		if (!granted && canAskAgain) {
			await requestForegroundPermissionsAsync();
			return;
		}
		await Linking.openSettings();
	} catch (error) {
		console.warn("The location settings could not be changed.", error);
	}
}
