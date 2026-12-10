import type { ListingStatus } from "./types/index.ts";

/** The statuses a listing can change to, like in the backend; "pending" can't be changed. */
export const statusTransitions: Partial<Record<ListingStatus, ListingStatus[]>> = {
	active: ["reserved", "deactivated"],
	reserved: ["active", "deactivated"],
	deactivated: ["active"],
};

export const statusOrder: ListingStatus[] = ["pending", "active", "reserved", "deactivated"];

/** The statuses shown as a badge on a listing; active and pending listings get none. */
export const badgeStatuses: ListingStatus[] = ["reserved", "deactivated"];
