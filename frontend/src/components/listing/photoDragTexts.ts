import type { Announcements, UniqueIdentifier } from "@dnd-kit/core";
import { t } from "@food-swap/shared/i18n";
import { photoMovedText } from "@food-swap/shared/photo-moves";

/** What screen readers say about a photo that can be dragged. */
export const SCREEN_READER_INSTRUCTIONS = {
	draggable: t("listings.photos.dragInstructions"),
};

/** The visible help while a photo is moved with the keyboard. */
export const KEYBOARD_HELP = t("listings.photos.keyboardHelp");

/** What dnd-kit announces while a photo moves; `place` gives a photo's number. */
export function announcements(place: (id: UniqueIdentifier) => number): Announcements {
	return {
		onDragStart: ({ active }) => t("listings.photos.dragStart", { index: place(active.id) }),
		onDragOver: ({ active, over }) =>
			over
				? t("listings.photos.dragOver", { index: place(active.id), place: place(over.id) })
				: undefined,
		onDragEnd: ({ active, over }) =>
			over
				? `${photoMovedText(place(active.id) - 1, place(over.id) - 1)}.`
				: t("listings.photos.dropped", { index: place(active.id) }),
		onDragCancel: ({ active }) => t("listings.photos.dragCancel", { index: place(active.id) }),
	};
}
