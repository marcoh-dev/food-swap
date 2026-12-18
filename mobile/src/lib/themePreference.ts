import Storage from "expo-sqlite/kv-store";
import { Appearance } from "react-native";
export const THEME_PREFERENCES = ["system", "light", "dark"] as const;
export type ThemePreference = (typeof THEME_PREFERENCES)[number];

// Not secret, so the kv-store is enough
const THEME_PREFERENCE_KEY = "theme_preference";

function isThemePreference(value: string | null): value is ThemePreference {
	return THEME_PREFERENCES.some((preference) => preference === value);
}

/** The saved choice; System when nothing was chosen yet or it can't be read. */
export function readThemePreference(): ThemePreference {
	try {
		const saved = Storage.getItemSync(THEME_PREFERENCE_KEY);
		return isThemePreference(saved) ? saved : "system";
	} catch (error) {
		console.warn("The theme choice could not be read.", error);
		return "system";
	}
}

//"auto" removes the override, so the app follows the device again
function applyThemePreference(preference: ThemePreference) {
	Appearance.setColorScheme(preference === "system" ? "auto" : preference);
}

/**Applies the choice right away and remembers it for the next start. */
export function setThemePreference(preference: ThemePreference) {
	applyThemePreference(preference);
	// If saving fails, the choice still holds for this session
	Storage.setItem(THEME_PREFERENCE_KEY, preference).catch((error: unknown) => {
		console.warn("The theme choice could not be saved.");
	});
}
/** Applies the saved choice; called once when the app starts. */
export function restoreThemePreference() {
	applyThemePreference(readThemePreference());
}
