/**
 * Moving a listing's photo without dragging: the app offers these as screen reader actions, the
 * website in a menu on each photo.
 */
export const PHOTO_MOVES = {
	forward: "Nach vorne verschieben",
	backward: "Nach hinten verschieben",
	cover: "Als Titelbild verwenden",
} as const;

export type PhotoMove = keyof typeof PHOTO_MOVES;

/** The moves that make sense for the photo at `index` of `count`: not forward from the front etc. */
export function photoMovesFor(index: number, count: number): PhotoMove[] {
	const moves: PhotoMove[] = [];
	if (index > 0) moves.push("forward");
	if (index < count - 1) moves.push("backward");
	if (index > 0) moves.push("cover");
	return moves;
}

/** Moves the photo at `from` one place forward, backward or to the front; `to` is where it went. */
export function movePhoto<T>(photos: T[], from: number, move: PhotoMove) {
	const to = move === "forward" ? from - 1 : move === "backward" ? from + 1 : 0;
	const photo = photos[from];
	if (photo === undefined) return { photos, to: from };
	const others = photos.filter((_, i) => i !== from);
	return { photos: [...others.slice(0, to), photo, ...others.slice(to)], to };
}

/** What a screen reader says after a photo moved, e.g. "Foto 2 ist jetzt Foto 1"; counted from 0. */
export function photoMovedText(from: number, to: number) {
	return `Foto ${from + 1} ist jetzt Foto ${to + 1}`;
}
