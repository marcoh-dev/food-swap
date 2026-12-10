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
		message: t("toasts.logged-out"),
	},
	"logged-out-everywhere": {
		type: "success",
		message: t("toasts.logged-out-everywhere"),
	},
	"logout-everywhere-error": {
		type: "error",
		message: t("toasts.logout-everywhere-error"),
	},
	"profile-saved": {
		type: "success",
		message: t("toasts.profile-saved"),
	},
	"user-deleted": {
		type: "success",
		message: t("toasts.user-deleted"),
	},
	"user-delete-error": {
		type: "error",
		message: t("toasts.user-delete-error"),
	},
	"listing-created": {
		type: "success",
		message: t("toasts.listing-created"),
	},
	"listing-photo-error": {
		type: "error",
		message: t("toasts.listing-photo-error"),
	},
	"listing-saved": {
		type: "success",
		message: t("toasts.listing-saved"),
	},
	"listing-deleted": {
		type: "info",
		message: t("toasts.listing-deleted"),
	},
	"listing-delete-error": {
		type: "error",
		message: t("toasts.listing-delete-error"),
	},
} as const satisfies Record<string, { type: ToastType; message: string }>;

export type ToastKey = keyof typeof toastMessages;

/** Whether a key from the URL belongs to one of the toastMessages. */
export function isToastKey(key: string): key is ToastKey {
	return Object.hasOwn(toastMessages, key);
}
