import { beforeEach, describe, expect, it, vi } from "vitest";

import {
	deleteListingPhotoAction,
	reorderListingPhotosAction,
	uploadListingPhotoAction,
} from "@/app/actions";
import { saveListingPhotos } from "@/lib/listingPhotos";

vi.mock("@/app/actions", () => ({
	deleteListingPhotoAction: vi.fn(),
	reorderListingPhotosAction: vi.fn(),
	uploadListingPhotoAction: vi.fn(),
}));

const deletePhoto = vi.mocked(deleteListingPhotoAction);
const uploadPhoto = vi.mocked(uploadListingPhotoAction);
const reorderPhotos = vi.mocked(reorderListingPhotosAction);

const savedA = { key: "image-a", url: "/images/a", imageId: "image-a" };
const savedB = { key: "image-b", url: "/images/b", imageId: "image-b" };
const newPhoto = { key: "new-1", url: "data:image/jpeg;base64,", file: new Blob(["x"]) };

beforeEach(() => {
	vi.clearAllMocks();
	deletePhoto.mockResolvedValue({ data: null });
	uploadPhoto.mockResolvedValue({ data: { id: "image-new", url: "/images/new" } });
	reorderPhotos.mockResolvedValue({ data: null });
});

describe("saveListingPhotos", () => {
	it("deletes removed photos before uploading new ones", async () => {
		const calls: string[] = [];
		deletePhoto.mockImplementation(async () => {
			calls.push("delete");
			return { data: null };
		});
		uploadPhoto.mockImplementation(async () => {
			calls.push("upload");
			return { data: { id: "image-new", url: "/images/new" } };
		});

		const allSaved = await saveListingPhotos("listing-1", [savedB, newPhoto], [savedA, savedB]);

		expect(allSaved).toBe(true);
		expect(deletePhoto).toHaveBeenCalledExactlyOnceWith("listing-1", "image-a");
		expect(uploadPhoto).toHaveBeenCalledOnce();
		expect(calls).toEqual(["delete", "upload"]);
	});

	it("leaves kept photos alone", async () => {
		expect(await saveListingPhotos("listing-1", [savedA, savedB], [savedA, savedB])).toBe(true);

		expect(deletePhoto).not.toHaveBeenCalled();
		expect(uploadPhoto).not.toHaveBeenCalled();
		expect(reorderPhotos).not.toHaveBeenCalled();
	});

	it("saves a changed order", async () => {
		expect(await saveListingPhotos("listing-1", [savedB, savedA], [savedA, savedB])).toBe(true);

		expect(reorderPhotos).toHaveBeenCalledExactlyOnceWith("listing-1", ["image-b", "image-a"]);
	});

	it("saves the order when a new photo comes before a saved one", async () => {
		// The backend adds the new photo last
		await saveListingPhotos("listing-1", [newPhoto, savedA], [savedA]);

		expect(reorderPhotos).toHaveBeenCalledExactlyOnceWith("listing-1", [
			"image-new",
			"image-a",
		]);
	});

	it("needs no order for new photos in the order they were added", async () => {
		// Like when creating: the uploads already go in the form's order
		await saveListingPhotos("listing-1", [newPhoto]);

		expect(reorderPhotos).not.toHaveBeenCalled();
	});

	it("puts a photo that couldn't be deleted last in the order", async () => {
		deletePhoto.mockResolvedValue({ error: "Das Foto konnte nicht gelöscht werden." });

		const allSaved = await saveListingPhotos("listing-1", [savedB], [savedA, savedB]);

		expect(allSaved).toBe(false);
		expect(reorderPhotos).toHaveBeenCalledExactlyOnceWith("listing-1", ["image-b", "image-a"]);
	});

	it("reports a failed order", async () => {
		reorderPhotos.mockResolvedValue({
			error: "Die Reihenfolge der Fotos konnte nicht gespeichert werden.",
		});

		expect(await saveListingPhotos("listing-1", [savedB, savedA], [savedA, savedB])).toBe(
			false,
		);
	});

	it("reports a failed photo but still saves the others", async () => {
		deletePhoto.mockResolvedValue({ error: "Das Foto konnte nicht gelöscht werden." });

		const allSaved = await saveListingPhotos("listing-1", [newPhoto], [savedA]);

		expect(allSaved).toBe(false);
		expect(uploadPhoto).toHaveBeenCalledOnce();
	});
});
