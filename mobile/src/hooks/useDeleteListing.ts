import { useMutation, useQueryClient } from "@tanstack/react-query";

import { deleteListing, listingQueryKey, LISTINGS_LIST_QUERY_KEY } from "@/api/listings";
import { showToast } from "@/lib/toast";

export function useDeleteListing() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: deleteListing,
		onSuccess: (_result, id) => {
			// Only marked as outdated: loading it again now would fail with a 404 while the screen closes
			void queryClient.invalidateQueries({
				queryKey: listingQueryKey(id),
				exact: true,
				refetchType: "none",
			});
			// The lists are loaded again, so the listing is gone there
			void queryClient.invalidateQueries({ queryKey: LISTINGS_LIST_QUERY_KEY });
			showToast("listing-deleted");
		},
	});
}
