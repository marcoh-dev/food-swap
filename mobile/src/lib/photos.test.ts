import { describe, expect, it, jest } from "@jest/globals";
import { ImageManipulator } from "expo-image-manipulator";

import { compressPhoto } from "@/lib/photos";

const mockImage = {
	saveAsync: jest.fn(async (_options: object) => ({
		uri: "file:///small.jpg",
		width: 1200,
		height: 900,
	})),
	release: jest.fn(),
};
const mockContext = { renderAsync: jest.fn(async () => mockImage), release: jest.fn() };

jest.mock("expo-image-manipulator", () => ({
	ImageManipulator: { manipulate: jest.fn(() => mockContext) },
	SaveFormat: { JPEG: "jpeg" },
}));

describe("compressPhoto", () => {
	it("limits the longest side to 1200 px and saves the photo as JPEG", async () => {
		// The library keeps the shape and doesn't enlarge smaller photos
		const result = await compressPhoto("file:///photo.heic");

		expect(ImageManipulator.manipulate).toHaveBeenCalledWith("file:///photo.heic", {
			maxWidth: 1200,
			maxHeight: 1200,
		});
		expect(mockImage.saveAsync).toHaveBeenCalledWith({ format: "jpeg", compress: 0.7 });
		expect(result).toEqual({ uri: "file:///small.jpg", width: 1200, height: 900 });
	});
});
