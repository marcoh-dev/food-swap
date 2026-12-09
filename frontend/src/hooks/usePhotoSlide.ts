import { useLayoutEffect, useRef } from "react";

/**
 * Slides photos from their old places to the new ones after a move without dragging (the arrows,
 * removing), like dnd-kit does while dragging; dnd-kit only animates its own drags. Call
 * `notePositions` right before changing `photos`; each photo hands its element in with `register`.
 */
export function usePhotoSlide(photos: unknown[]) {
	const nodes = useRef(new Map<string, HTMLElement>());
	const positionsBefore = useRef<{ lefts: Map<string, number>; movedKey?: string }>(undefined);

	/** Notes where each photo is; the moved photo slides above the others. */
	function notePositions(movedKey?: string) {
		const lefts = new Map(
			[...nodes.current].map(([key, node]) => [key, node.getBoundingClientRect().left]),
		);
		positionsBefore.current = { lefts, movedKey };
	}

	/** The ref callback for the photo with `key`. */
	function register(key: string) {
		return (node: HTMLElement | null) => {
			if (node) nodes.current.set(key, node);
			else nodes.current.delete(key);
		};
	}

	useLayoutEffect(() => {
		const before = positionsBefore.current;
		positionsBefore.current = undefined;
		if (!before) return;
		for (const [key, node] of nodes.current) {
			const left = before.lefts.get(key);
			if (left === undefined) continue;
			const offset = left - node.getBoundingClientRect().left;
			if (offset === 0) continue;
			const zIndex = key === before.movedKey ? 10 : 1;
			// Not in jsdom, which has no animations
			node.animate?.(
				[
					{ transform: `translateX(${offset}px)`, zIndex },
					{ transform: "translateX(0)", zIndex },
				],
				{ duration: 200, easing: "ease" },
			);
		}
	}, [photos]);

	return { notePositions, register };
}
