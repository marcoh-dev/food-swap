/**
 * What a push shows (texts from `chatNotification` in @food-swap/shared); the service worker and
 * the app also get `chatId` to open the chat.
 */
export type PushMessage = {
	title: string;
	body: string;
	chatId: string;
};
