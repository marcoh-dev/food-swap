import type { ListingFormValues } from "@food-swap/shared/schemas/listing";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { createListing, LISTINGS_QUERY_KEY, uploadListingPhoto } from "@/api/listings";
import { deletePhoto } from "@/lib/photos";
import { askForPushPermission } from "@/lib/pushNotifications";
import { showToast } from "@/lib/toast";

/** The form's values and the local URIs of the chosen photos, in order. */
type NewListingInput = { values: ListingFormValues; photos: string[] };

/**
 * Creates a listing, then uploads its photos one by one in their order. A failed photo doesn't
 * fail the listing, which exists by then: the rest are still uploaded and a toast says so. The
 * local photo files are deleted afterwards.
 */
async function createListingWithPhotos({ values, photos }: NewListingInput) {
	const listing = await createListing(values);

	let failedPhotos = 0;
	for (const uri of photos) {
		try {
			await uploadListingPhoto(listing.id, uri);
		} catch {
			failedPhotos++;
		} finally {
			// The listing exists now, so a failed photo can't be sent again either
			deletePhoto(uri);
		}
	}

	return { listing, failedPhotos };
}

export function useCreateListing() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: createListingWithPhotos,
		onSuccess: ({ failedPhotos }) => {
			showToast("listing-created");
			if (failedPhotos > 0) {
				showToast("listing-photo-error");
			}
			// After the uploads, so the lists show the cover photo
			void queryClient.invalidateQueries({ queryKey: LISTINGS_QUERY_KEY });
			void askForPushPermission("listing");
		},
	});
}
