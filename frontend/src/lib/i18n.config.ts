import { resources } from "@food-swap/shared/i18n";
import { defineConfig } from "next-i18next";

/** German only for now, without a language in the URL; the texts come from the shared package. */
export const i18nConfig = defineConfig({
	supportedLngs: ["de"],
	fallbackLng: "de",
	defaultNS: "translation",
	localeInPath: false,
	resources,
	// React escapes on its own
	i18nextOptions: { interpolation: { escapeValue: false } },
});
