import { createContext, useContext } from "react";

/**
 * Stops or restarts the scrolling of the list around a component, e.g. while a finger is on the
 * map in the list's header. Changes the native list directly instead of re-rendering it, so the
 * lock takes effect before the list starts to scroll.
 */
export type SetScrollLocked = (isLocked: boolean) => void;

export const ListScrollLockContext = createContext<SetScrollLocked | null>(null);

/** The lock of the surrounding list; null outside of one */
export function useListScrollLock(): SetScrollLocked | null {
	return useContext(ListScrollLockContext);
}
