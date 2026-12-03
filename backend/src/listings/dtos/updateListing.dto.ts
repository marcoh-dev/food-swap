import { PartialType } from "@nestjs/mapped-types";

import { CreateListingDto } from "./createListing.dto.ts";

export class UpdateListingDto extends PartialType(CreateListingDto) {}
