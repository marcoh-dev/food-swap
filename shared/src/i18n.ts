import i18next from "i18next";

import { de } from "./locales/de/index.ts";

export const resources = { de: { translation: de } };

declare module "i18next" {
	interface CustomTypeOptions {
		resources: { translation: typeof de };
	}
}

/**
 * An i18next instance for texts outside React components, e.g. the push texts the backend sends;
 * components use the apps' own instances with the same resources.
 */
export const i18n = i18next.createInstance();
void i18n.init({
	lng: "de",
	fallbackLng: "de",
	resources,
	// React escapes on its own, and push texts are plain text
	interpolation: { escapeValue: false },
	initAsync: false,
});

export const t = i18n.t.bind(i18n);
