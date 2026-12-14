import "@testing-library/jest-dom/vitest";

import { i18n } from "@food-swap/shared/i18n";
import { cleanup } from "@testing-library/react";
import { setI18n } from "react-i18next";
import { afterEach } from "vitest";

// Components outside the I18nProvider (tests) get the shared texts
setI18n(i18n);

// Vitest doesn't run Testing Library's automatic cleanup without globals
afterEach(() => {
	cleanup();
});
