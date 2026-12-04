export type ImageType = "image/jpeg" | "image/png" | "image/webp";

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/**
 * The image type from the file's first bytes, or null if it's none of the allowed ones. Doesn't
 * trust the file name or the type the client sends.
 */
export function detectImageType(file: Buffer): ImageType | null {
	if (file[0] === 0xff && file[1] === 0xd8 && file[2] === 0xff) return "image/jpeg";
	if (PNG_SIGNATURE.every((byte, index) => file[index] === byte)) return "image/png";
	if (file.toString("latin1", 0, 4) === "RIFF" && file.toString("latin1", 8, 12) === "WEBP") {
		return "image/webp";
	}
	return null;
}
