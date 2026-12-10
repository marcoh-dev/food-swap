import { t } from "./i18n.ts";
import type { ListingStatus } from "./types/index.ts";

/** The statuses a listing can change to, like in the backend; "pending" can't be changed. */
export const statusTransitions: Partial<Record<ListingStatus, ListingStatus[]>> = {
	active: ["reserved", "deactivated"],
	reserved: ["active", "deactivated"],
	deactivated: ["active"],
};

export const statusLabels: Record<ListingStatus, string> = {
	pending: t("listings.status.pending"),
	active: t("listings.status.active"),
	reserved: t("listings.status.reserved"),
	deactivated: t("listings.status.deactivated"),
};

export const statusOrder: ListingStatus[] = ["pending", "active", "reserved", "deactivated"];
