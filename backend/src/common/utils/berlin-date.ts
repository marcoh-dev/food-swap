import { TIME_ZONE } from "@food-swap/shared/dates";

const DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function timeZoneOffset(date: Date): number {
	const parts = new Intl.DateTimeFormat("en-US", {
		timeZone: TIME_ZONE,
		hourCycle: "h23",
		year: "numeric",
		month: "numeric",
		day: "numeric",
		hour: "numeric",
		minute: "numeric",
		second: "numeric",
	}).formatToParts(date);
	const part = (type: string) => Number(parts.find((entry) => entry.type === type)?.value);
	const asUtc = Date.UTC(
		part("year"),
		part("month") - 1,
		part("day"),
		part("hour"),
		part("minute"),
		part("second"),
	);

	return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/** Parses "YYYY-MM-DD HH:mm[:ss.SSS]" as Berlin local time. */
export function berlinTime(local: string): Date {
	const match = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})(?::(\d{2})\.(\d{3}))?$/.exec(local);
	if (!match) throw new Error(`Invalid date "${local}"`);

	const [, year, month, day, hour, minute, second, ms] = match.map((part = "0") =>
		Number(part),
	) as [number, number, number, number, number, number, number, number];
	const guess = Date.UTC(year, month - 1, day, hour, minute, second, ms);
	const offset = timeZoneOffset(new Date(guess - timeZoneOffset(new Date(guess))));

	return new Date(guess - offset);
}

export function isCalendarDay(day: string): boolean {
	const match = DAY_PATTERN.exec(day);
	if (!match) return false;

	const [, year, month, date] = match.map(Number) as [number, number, number, number];
	const parsed = new Date(Date.UTC(year, month - 1, date));

	return (
		parsed.getUTCFullYear() === year &&
		parsed.getUTCMonth() === month - 1 &&
		parsed.getUTCDate() === date
	);
}

/** The last millisecond of a "YYYY-MM-DD" day in Berlin. */
export function endOfDay(day: string): Date {
	return berlinTime(`${day} 23:59:59.999`);
}
