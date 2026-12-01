export const MISSING_PLACE_MESSAGE = "Bitte wähle einen Ort aus der Liste aus.";

/** Shown when "Aktuellen Standort verwenden" can't find a place. */
export const LOCATION_FAILED_MESSAGE =
	"Standort konnte nicht ermittelt werden. Bitte gib einen Ort ein.";

export const LOGIN_FAILED_MESSAGE =
	"Anmeldung fehlgeschlagen. Benutzername oder Passwort ist falsch.";

/** Shown for taken and reserved usernames alike, so the reserved list can't be found out by trying. */
export const USERNAME_UNAVAILABLE_MESSAGE = "Dieser Benutzername ist nicht verfügbar.";

export const NAME_UNAVAILABLE_MESSAGE = "Dieser Name ist nicht verfügbar.";

/** Shown when the backend blocks further login attempts from this IP for a while (429). */
export const LOGIN_RATE_LIMITED_MESSAGE =
	"Zu viele Anmeldeversuche. Bitte warte ein paar Minuten und versuche es dann erneut.";

/** Shown when the backend blocks further registrations from this IP for a while (429). */
export const REGISTRATION_RATE_LIMITED_MESSAGE =
	"Zu viele Registrierungen von diesem Gerät. Bitte versuche es später erneut.";
