import type { ListingResponse } from "@food-swap/shared/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { listingQueryKey, LISTINGS_LIST_QUERY_KEY, updateListingStatus } from "@/api/listings";

export function useUpdateListingStatus() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: updateListingStatus,
		onSuccess: (_result, { id, status }) => {
			// The detail screen shows the new status right away; only the status changed, the rest of
			// the cached listing stays as it is
			queryClient.setQueryData<ListingResponse>(listingQueryKey(id), (listing) =>
				listing ? { ...listing, status } : listing,
			);
			// The lists are loaded again: deactivated listings disappear, reserved ones get a badge
			void queryClient.invalidateQueries({ queryKey: LISTINGS_LIST_QUERY_KEY });
		},
	});
}
