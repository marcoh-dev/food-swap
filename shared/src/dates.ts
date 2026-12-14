import { t } from "./i18n.ts";
/**
 * Listings end at 23:59 Berlin time on their last day, so days are counted in
 * Berlin time on the server, in every browser and in the app.
 */
export const TIME_ZONE = "Europe/Berlin";

/** Listings ending within this many days get an "ends soon" badge. */
export const ENDING_SOON_DAYS = 7;

/**
 * Ended listings are deleted this many days after their end day (same rule as
 * the backend cleanup in listings.service.ts).
 */
export const DELETE_AFTER_DAYS = 28;

const MILLISECONDS_PER_DAY = 1000 * 60 * 60 * 24;

/** The Berlin calendar day of a point in time as "YYYY-MM-DD". */
export function getBerlinDay(date: Date = new Date()): string {
	const parts = new Intl.DateTimeFormat("de-DE", {
		timeZone: TIME_ZONE,
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	}).formatToParts(date);
	const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value;

	return `${part("year")}-${part("month")}-${part("day")}`;
}

/** The Berlin time of a point in time as "HH:MM". */
export function formatTime(isoDate: string): string {
	const date = new Date(isoDate);

	if (Number.isNaN(date.getTime())) return "";

	return date.toLocaleTimeString("de-DE", {
		hour: "2-digit",
		minute: "2-digit",
		timeZone: TIME_ZONE,
	});
}

function toUtcTime(day: string): number {
	const [year, month, date] = day.split("-").map(Number) as [number, number, number];
	return Date.UTC(year, month - 1, date);
}

/** Calendar days from today until the Berlin day of isoDate (0 = today, negative = past). */
export function getDaysUntil(isoDate: string, now: Date = new Date()): number {
	const endDay = getBerlinDay(new Date(isoDate));
	const today = getBerlinDay(now);

	return Math.round((toUtcTime(endDay) - toUtcTime(today)) / MILLISECONDS_PER_DAY);
}

/** Shifts a "YYYY-MM-DD" day by days and/or months. */
export function shiftDay(day: string, { days = 0, months = 0 }): string {
	const [year, month, date] = day.split("-").map(Number) as [number, number, number];
	const shifted = new Date(Date.UTC(year, month - 1 + months, date + days));

	return shifted.toISOString().slice(0, 10);
}

function formatDayWithoutYear(day: string): string {
	const [, month, date] = day.split("-");
	return `${date}.${month}.`;
}

/** The Berlin date of a point in time as "DD.MM.YYYY". */
export function formatDate(isoDate: string): string {
	const date = new Date(isoDate);

	if (Number.isNaN(date.getTime())) return "";

	return date.toLocaleDateString("de-DE", {
		day: "2-digit",
		month: "2-digit",
		year: "numeric",
		timeZone: TIME_ZONE,
	});
}

/** "Heute", "Gestern" or the date ("DD.MM.YYYY"), e.g. for the day separators in a chat. */
export function formatDayLabel(isoDate: string, now: Date = new Date()): string {
	const daysAgo = -getDaysUntil(isoDate, now);

	if (daysAgo === 0) return t("common.dates.today");
	if (daysAgo === 1) return t("common.dates.yesterday");
	return formatDate(isoDate);
}

/** For the chat list, like messengers: the time today, "Gestern" yesterday, otherwise the date. */
export function formatChatListTime(isoDate: string, now: Date = new Date()): string {
	return getDaysUntil(isoDate, now) === 0 ? formatTime(isoDate) : formatDayLabel(isoDate, now);
}

/** "heute, 14:05", "gestern, 14:05" or "18.11." for older dates. */
export function formatListingDate(
	isoDate: string | null | undefined,
	now: Date = new Date(),
): string | null {
	if (!isoDate) return null;

	const date = new Date(isoDate);

	if (Number.isNaN(date.getTime())) return null;

	const day = getBerlinDay(date);
	const today = getBerlinDay(now);

	if (day === today) {
		return t("common.dates.todayAt", { time: formatTime(isoDate) });
	}

	if (day === shiftDay(today, { days: -1 })) {
		return t("common.dates.yesterdayAt", { time: formatTime(isoDate) });
	}

	return date.toLocaleDateString("de-DE", {
		day: "2-digit",
		month: "2-digit",
		timeZone: TIME_ZONE,
	});
}

/** "Abgelaufen", "Läuft heute ab", "Noch 3 Tage" or "Bis …" further ahead. */
export function getEndDateLabel(
	daysLeft: number,
	endDate: string,
	variant: "relative" | "full" = "full",
): string {
	if (daysLeft < 0) return t("listings.endDate.expired");
	if (daysLeft === 0) return t("listings.endDate.endsToday");
	if (daysLeft <= ENDING_SOON_DAYS) return t("listings.endDate.daysLeft", { count: daysLeft });

	const date = variant === "full" ? formatDate(endDate) : formatListingDate(endDate);
	return t("listings.endDate.until", { date });
}

export function isExpired(isoDate: string, now: Date = new Date()): boolean {
	return getDaysUntil(isoDate, now) < 0;
}

function getDeletionDay(endDate: string): string {
	return shiftDay(getBerlinDay(new Date(endDate)), { days: DELETE_AFTER_DAYS + 1 });
}

/** "Wird am 19.12. gelöscht" once a listing has ended, otherwise null. */
export function getDeletionLabel(endDate: string, now: Date = new Date()): string | null {
	if (!isExpired(endDate, now)) return null;

	return t("listings.endDate.deletedOn", { date: formatDayWithoutYear(getDeletionDay(endDate)) });
}
