import { useMutation, useQueryClient } from "@tanstack/react-query";

import { createListing, LISTINGS_QUERY_KEY } from "@/api/listings";
import { askForPushPermission } from "@/lib/pushNotifications";
import { showToast } from "@/lib/toast";

export function useCreateListing() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: createListing,
		onSuccess: () => {
			showToast("listing-created");
			void queryClient.invalidateQueries({ queryKey: LISTINGS_QUERY_KEY });
			void askForPushPermission("listing");
		},
	});
}
