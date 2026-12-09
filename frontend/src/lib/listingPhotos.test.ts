import { beforeEach, describe, expect, it, vi } from "vitest";

import { deleteListingPhotoAction, uploadListingPhotoAction } from "@/app/actions";
import { saveListingPhotos } from "@/lib/listingPhotos";

vi.mock("@/app/actions", () => ({
	deleteListingPhotoAction: vi.fn(),
	uploadListingPhotoAction: vi.fn(),
}));

const deletePhoto = vi.mocked(deleteListingPhotoAction);
const uploadPhoto = vi.mocked(uploadListingPhotoAction);

const savedA = { key: "image-a", url: "/images/a", imageId: "image-a" };
const savedB = { key: "image-b", url: "/images/b", imageId: "image-b" };
const newPhoto = { key: "new-1", url: "data:image/jpeg;base64,", file: new Blob(["x"]) };

beforeEach(() => {
	vi.clearAllMocks();
	deletePhoto.mockResolvedValue({ data: null });
	uploadPhoto.mockResolvedValue({ data: { id: "image-new", url: "/images/new" } });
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
	});

	it("reports a failed photo but still saves the others", async () => {
		deletePhoto.mockResolvedValue({ error: "Das Foto konnte nicht gelöscht werden." });

		const allSaved = await saveListingPhotos("listing-1", [newPhoto], [savedA]);

		expect(allSaved).toBe(false);
		expect(uploadPhoto).toHaveBeenCalledOnce();
	});
});
