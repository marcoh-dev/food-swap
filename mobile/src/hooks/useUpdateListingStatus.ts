import { useMutation, useQueryClient } from "@tanstack/react-query";

import { listingQueryKey, LISTINGS_LIST_QUERY_KEY, updateListingStatus } from "@/api/listings";

export function useUpdateListingStatus() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: updateListingStatus,
		onSuccess: (listing) => {
			// The detail screen shows the new status right away, without loading it again
			queryClient.setQueryData(listingQueryKey(listing.id), listing);
			// The lists are loaded again: deactivated listings disappear, reserved ones get a badge
			void queryClient.invalidateQueries({ queryKey: LISTINGS_LIST_QUERY_KEY });
		},
	});
}
