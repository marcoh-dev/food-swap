// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import EndDateBadge from "@/components/listing/EndDateBadge";

beforeEach(() => {
	vi.useFakeTimers({ now: new Date("2026-12-11T12:00:00Z") });
});

afterEach(() => {
	cleanup();
	vi.useRealTimers();
});

function badgeText(endDate: string) {
	return render(<EndDateBadge listing={{ endDate }} />).container.textContent;
}

describe("EndDateBadge", () => {
	it("shows how long a listing runs only in its last week", () => {
		expect(badgeText("2026-12-19T22:59:00Z")).toBe("");
		expect(badgeText("2026-12-13T22:59:00Z")).toBe("Noch 2 Tage");
		expect(badgeText("2026-12-11T22:59:00Z")).toBe("Läuft heute ab");
	});

	it("shows that a listing has ended", () => {
		expect(badgeText("2026-12-10T22:59:00Z")).toBe("Abgelaufen");
	});
});
