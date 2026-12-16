// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";

import ListingGallery from "@/components/listing/ListingGallery";

// The images' addresses are built from the backend address
vi.mock("@/env", () => ({ env: { NEXT_PUBLIC_FOODSWAP_API_URL: "http://localhost:3000" } }));

// jsdom has no media queries or observers, which Embla needs; these stand-ins do nothing
beforeAll(() => {
	window.matchMedia = (query) =>
		({
			matches: false,
			media: query,
			addListener: () => {},
			removeListener: () => {},
			addEventListener: () => {},
			removeEventListener: () => {},
		}) as unknown as MediaQueryList;
	class NoopObserver {
		observe() {}
		unobserve() {}
		disconnect() {}
	}
	window.ResizeObserver = NoopObserver as unknown as typeof ResizeObserver;
	window.IntersectionObserver = NoopObserver as unknown as typeof IntersectionObserver;
});

const images = [
	{ id: "image-a", url: "https://example.com/a.jpg" },
	{ id: "image-b", url: "https://example.com/b.jpg" },
	{ id: "image-c", url: "https://example.com/c.jpg" },
];

describe("ListingGallery", () => {
	it("shows all photos in the slider", () => {
		render(<ListingGallery images={images} title="Kartoffeln" />);

		expect(screen.getByAltText("Foto 1 von 3: Kartoffeln")).toBeInTheDocument();
		expect(screen.getByAltText("Foto 3 von 3: Kartoffeln")).toBeInTheDocument();
	});

	it("marks the first thumbnail as the current photo", () => {
		render(<ListingGallery images={images} title="Kartoffeln" />);

		expect(screen.getByRole("button", { name: "Foto 1 von 3 anzeigen" })).toHaveAttribute(
			"aria-current",
			"true",
		);
	});

	it("can be focused to switch photos with the arrow keys", () => {
		render(<ListingGallery images={images} title="Kartoffeln" />);

		expect(screen.getByRole("region", { name: "Fotos" })).toHaveAttribute("tabindex", "0");
	});

	it("only shows the current photo to screen readers", () => {
		render(<ListingGallery images={images} title="Kartoffeln" />);

		expect(screen.getByRole("img", { name: "Foto 1 von 3: Kartoffeln" })).toBeInTheDocument();
		expect(screen.queryByRole("img", { name: "Foto 2 von 3: Kartoffeln" })).toBeNull();
	});

	it("can't be dragged with a single photo", () => {
		render(<ListingGallery images={images.slice(0, 1)} title="Kartoffeln" />);

		expect(screen.getByAltText("Kartoffeln").parentElement?.className).not.toContain(
			"cursor-grab",
		);
		expect(screen.queryByRole("button")).toBeNull();
		expect(screen.getByRole("region", { name: "Fotos" })).not.toHaveAttribute("tabindex");
	});
});
