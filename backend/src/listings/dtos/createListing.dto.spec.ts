import {
	DESCRIPTION_MAX_LENGTH,
	IMAGE_URL_MAX_LENGTH,
	TITLE_MAX_LENGTH,
} from "@food-swap/shared/schemas/listing";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";

import { CreateListingDto } from "./createListing.dto.ts";

const errorsFor = async (property: string, value: string) => {
	const dto = plainToInstance(CreateListingDto, {
		title: "Zucchini",
		description: "Aus dem Garten",
		placeId: "7f1c2a4e-9b3d-4c5e-8f6a-1b2c3d4e5f60",
		type: "giveaway",
		[property]: value,
	});
	const errors = await validate(dto);
	return errors.filter((error) => error.property === property);
};

describe("CreateListingDto", () => {
	it("accepts lengths up to the limits from shared and rejects one more", async () => {
		for (const [property, max] of [
			["title", TITLE_MAX_LENGTH],
			["description", DESCRIPTION_MAX_LENGTH],
			["image", IMAGE_URL_MAX_LENGTH],
		] as const) {
			expect(await errorsFor(property, "a".repeat(max))).toHaveLength(0);
			expect(await errorsFor(property, "a".repeat(max + 1))).toHaveLength(1);
		}
	});
});
