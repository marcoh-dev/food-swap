import { expect, it } from "vitest";

import { i18n, t } from "./i18n.ts";
import { de } from "./locales/de/index.ts";

it("puts the app name into the texts that mention it", () => {
	expect(t("common.appName")).toBe("FoodSwap");
	expect(t("nav.home")).toBe("FoodSwap – Startseite");
	expect(t("about.welcome.title")).toBe("Willkommen bei FoodSwap!");
});

// A typo in $t(…) is no type error, and i18next would show the key instead of the text
it("nests only texts that exist", () => {
	const nested = JSON.stringify(de).match(/\$t\([^)]+\)/g) ?? [];
	const missing = nested.map((match) => match.slice(3, -1)).filter((key) => !i18n.exists(key));
	expect(nested.length).toBeGreaterThan(0);
	expect(missing).toEqual([]);
});
