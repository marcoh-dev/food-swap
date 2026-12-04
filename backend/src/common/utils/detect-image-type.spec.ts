import { detectImageType } from "./detect-image-type.ts";

const bytes = (...values: number[]) => Buffer.from(values);
const text = (value: string) => Buffer.from(value, "latin1");

describe("detectImageType", () => {
	it("detects JPEG, PNG and WebP by their first bytes", () => {
		expect(detectImageType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("image/jpeg");
		expect(detectImageType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00))).toBe(
			"image/png",
		);
		// RIFF, 4 bytes of file size, then WEBP
		expect(detectImageType(text("RIFF\x24\x00\x00\x00WEBPVP8 "))).toBe("image/webp");
	});

	it("rejects other files, whatever their name says", () => {
		// GIF, a RIFF file that isn't WebP (WAV), text and an empty file
		expect(detectImageType(text("GIF89a"))).toBeNull();
		expect(detectImageType(text("RIFF\x24\x00\x00\x00WAVEfmt "))).toBeNull();
		expect(detectImageType(text("<script>alert(1)</script>"))).toBeNull();
		expect(detectImageType(Buffer.alloc(0))).toBeNull();
	});
});
