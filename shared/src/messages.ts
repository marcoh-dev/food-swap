import { t } from "./i18n.ts";

export const MISSING_PLACE_MESSAGE = t("places.missing");

/** Shown when "Aktuellen Standort verwenden" can't find a place. */
export const LOCATION_FAILED_MESSAGE = t("places.locationFailed");

export const LOGIN_FAILED_MESSAGE = t("auth.login.failed");

/** Shown for taken and reserved usernames alike, so the reserved list can't be found out by trying. */
export const USERNAME_UNAVAILABLE_MESSAGE = t("auth.username.unavailable");

export const NAME_UNAVAILABLE_MESSAGE = t("profile.name.unavailable");

/** Shown when the backend blocks further login attempts from this IP for a while (429). */
export const LOGIN_RATE_LIMITED_MESSAGE = t("auth.login.rateLimited");

/** Shown when the backend blocks further registrations from this IP for a while (429). */
export const REGISTRATION_RATE_LIMITED_MESSAGE = t("auth.registration.rateLimited");
