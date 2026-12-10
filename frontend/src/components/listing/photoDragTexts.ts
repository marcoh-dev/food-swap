import type { Announcements, UniqueIdentifier } from "@dnd-kit/core";
import { photoMovedText } from "@food-swap/shared/photo-moves";

/** What screen readers say about a photo that can be dragged. */
export const SCREEN_READER_INSTRUCTIONS = {
	draggable:
		"Drücke die Leertaste, um das Foto aufzunehmen. Verschiebe es mit den Pfeiltasten und lege es mit der Leertaste ab. Escape bricht das Verschieben ab.",
};

/** The visible help while a photo is moved with the keyboard. */
export const KEYBOARD_HELP =
	"Mit den Pfeiltasten verschieben, Leertaste legt ab, Escape bricht ab.";

/** German texts for what dnd-kit announces while a photo moves; `place` gives a photo's number. */
export function announcements(place: (id: UniqueIdentifier) => number): Announcements {
	return {
		onDragStart: ({ active }) => `Foto ${place(active.id)} aufgenommen.`,
		onDragOver: ({ active, over }) =>
			over ? `Foto ${place(active.id)} ist über Platz ${place(over.id)}.` : undefined,
		onDragEnd: ({ active, over }) =>
			over
				? `${photoMovedText(place(active.id) - 1, place(over.id) - 1)}.`
				: `Foto ${place(active.id)} abgelegt.`,
		onDragCancel: ({ active }) =>
			`Verschieben abgebrochen, Foto ${place(active.id)} bleibt an seinem Platz.`,
	};
}
