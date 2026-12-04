export type ToastType = "success" | "info" | "warning" | "error";

/** Toasts by key, the same texts on the web and in the app: `showToast(key)`, on the web also `?toast=key` after a server redirect. */
export const toastMessages = {
	registered: {
		type: "success",
		message: "Registrierung erfolgreich! Willkommen bei FoodSwap.",
	},
	"logged-out": {
		type: "success",
		message: "Du wurdest abgemeldet.",
	},
	"logged-out-everywhere": {
		type: "success",
		message: "Du wurdest auf allen Geräten abgemeldet.",
	},
	"logout-everywhere-error": {
		type: "error",
		message: "Abmelden auf allen Geräten hat nicht geklappt. Bitte versuche es nochmal.",
	},
	"profile-saved": {
		type: "success",
		message: "Profil gespeichert.",
	},
	"user-deleted": {
		type: "success",
		message: "Dein Konto wurde gelöscht.",
	},
	"user-delete-error": {
		type: "error",
		message: "Dein Konto konnte nicht gelöscht werden.",
	},
	"listing-created": {
		type: "success",
		message: "Angebot erstellt.",
	},
	"listing-photo-error": {
		type: "error",
		message: "Nicht alle Fotos konnten hochgeladen werden.",
	},
	"listing-saved": {
		type: "success",
		message: "Angebot gespeichert.",
	},
	"listing-deleted": {
		type: "info",
		message: "Angebot gelöscht.",
	},
	"listing-delete-error": {
		type: "error",
		message: "Das Angebot konnte nicht gelöscht werden.",
	},
} as const satisfies Record<string, { type: ToastType; message: string }>;

export type ToastKey = keyof typeof toastMessages;

/** Whether a key from the URL belongs to one of the toastMessages. */
export function isToastKey(key: string): key is ToastKey {
	return Object.hasOwn(toastMessages, key);
}
