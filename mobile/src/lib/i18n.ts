// Hermes on iOS has no Intl.PluralRules, which i18next needs for plurals; only added when missing
import "@formatjs/intl-pluralrules/polyfill.js";
import "@formatjs/intl-pluralrules/locale-data/de.js";

import { i18n } from "@food-swap/shared/i18n";
import { setI18n } from "react-i18next";

// Components get the shared instance through useTranslation(), plain functions use its t
setI18n(i18n);
