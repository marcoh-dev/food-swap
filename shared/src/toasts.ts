import { t } from "./i18n.ts";

export type ToastType = "success" | "info" | "warning" | "error";

/** Toasts by key, the same texts on the web and in the app: `showToast(key)`, on the web also `?toast=key` after a server redirect. */
export const toastMessages = {
	registered: {
		type: "success",
		message: t("toasts.registered"),
	},
	"logged-out": {
		type: "success",
		message: t("toasts.loggedOut"),
	},
	"logged-out-everywhere": {
		type: "success",
		message: t("toasts.loggedOutEverywhere"),
	},
	"logout-everywhere-error": {
		type: "error",
		message: t("toasts.logoutEverywhereError"),
	},
	"profile-saved": {
		type: "success",
		message: t("toasts.profileSaved"),
	},
	"user-deleted": {
		type: "success",
		message: t("toasts.userDeleted"),
	},
	"user-delete-error": {
		type: "error",
		message: t("toasts.userDeleteError"),
	},
	"listing-created": {
		type: "success",
		message: t("toasts.listingCreated"),
	},
	"listing-photo-error": {
		type: "error",
		message: t("toasts.listingPhotoError"),
	},
	"listing-saved": {
		type: "success",
		message: t("toasts.listingSaved"),
	},
	"listing-deleted": {
		type: "info",
		message: t("toasts.listingDeleted"),
	},
	"listing-delete-error": {
		type: "error",
		message: t("toasts.listingDeleteError"),
	},
	"favorite-add-error": {
		type: "error",
		message: t("toasts.favoriteAddError"),
	},
	"favorite-remove-error": {
		type: "error",
		message: t("toasts.favoriteRemoveError"),
	},
} as const satisfies Record<string, { type: ToastType; message: string }>;

export type ToastKey = keyof typeof toastMessages;

/** Whether a key from the URL belongs to one of the toastMessages. */
export function isToastKey(key: string): key is ToastKey {
	return Object.hasOwn(toastMessages, key);
}
