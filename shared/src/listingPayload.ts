import type { ListingFormValues } from "./schemas/listing.schemas";
import type { NewListing } from "./types";

// The backend ends the listing at 23:59 Berlin time on that day and uses its
// default duration when no day is sent.
export function toNewListing(values: ListingFormValues, endDate?: string): NewListing {
	return {
		title: values.title,
		description: values.description,
		image: values.image,
		placeId: values.placeId,
		type: values.type,
		categoryId: values.categoryId || null,
		tagIds: values.tagIds,
		endDate: endDate || undefined,
	};
}
