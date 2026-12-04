import { describe, expect, it } from "vitest";

import { resolveImageUrl } from "./images.ts";

const API_URL = "https://api.example.com";

describe("resolveImageUrl", () => {
	it("puts the backend's address in front of an uploaded photo", () => {
		expect(resolveImageUrl("/images/abc", API_URL)).toBe("https://api.example.com/images/abc");
	});

	it("keeps an image hosted elsewhere as it is", () => {
		// The Pexels photos of the mock data
		const url = "https://images.pexels.com/photos/1/pexels-photo-1.jpeg";
		expect(resolveImageUrl(url, API_URL)).toBe(url);
	});
});
