import { t } from "./i18n.ts";

// Long enough to recognise the message, short enough for one notification line or two
const PREVIEW_LENGTH = 100;

type ChatNotificationInput = {
	/** The sender's profile name, or their username without one. */
	senderName: string;
	/** null when the listing was deleted. */
	listingTitle: string | null;
	content: string;
};

/**
 * Title and text of the notification for a new chat message: the web's in-tab notification and
 * the push the backend sends to browsers and the app.
 */
export function chatNotification({ senderName, listingTitle, content }: ChatNotificationInput) {
	const preview =
		content.length > PREVIEW_LENGTH
			? `${content.slice(0, PREVIEW_LENGTH - 1).trimEnd()}…`
			: content;

	return {
		title: t("chats.notification.title", { senderName }),
		body: t("chats.notification.body", {
			listingTitle: listingTitle ?? t("common.deletedListing"),
			preview,
		}),
	};
}
