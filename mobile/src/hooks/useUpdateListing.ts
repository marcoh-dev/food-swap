import { useMutation, useQueryClient } from "@tanstack/react-query";

import { listingQueryKey, LISTINGS_LIST_QUERY_KEY, updateListing } from "@/api/listings";
import { showToast } from "@/lib/toast";

export function useUpdateListing() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: updateListing,
		onSuccess: (listing) => {
			// The detail screen shows the saved listing right away, without loading it again
			queryClient.setQueryData(listingQueryKey(listing.id), listing);
			// The lists are loaded again: order, search and paging decide where it appears
			void queryClient.invalidateQueries({
				queryKey: LISTINGS_LIST_QUERY_KEY,
			});
			showToast("listing-saved");
		},
	});
}
