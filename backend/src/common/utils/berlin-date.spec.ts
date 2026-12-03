import { endOfDay } from "./berlin-date.ts";

describe("berlin-date", () => {
	it("ends the day at 23:59:59.999 Berlin time on the change to summer time", () => {
		// On 29.03.2026 Berlin switches to UTC+2, so the day ends at 21:59 UTC
		expect(endOfDay("2026-03-29").toISOString()).toBe("2026-03-29T21:59:59.999Z");
	});

	it("ends the day at 23:59:59.999 Berlin time on the change to winter time", () => {
		// On 25.10.2026 Berlin switches back to UTC+1, so the day ends at 22:59 UTC
		expect(endOfDay("2026-10-25").toISOString()).toBe("2026-10-25T22:59:59.999Z");
	});
});
