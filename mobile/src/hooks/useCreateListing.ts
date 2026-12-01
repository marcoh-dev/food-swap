import { useMutation, useQueryClient } from "@tanstack/react-query";

import { createListing, LISTINGS_QUERY_KEY } from "@/api/listings";
import { askForPushPermission } from "@/lib/pushNotifications";

export function useCreateListing() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: createListing,
		onSuccess: () => {
			void queryClient.invalidateQueries({ queryKey: LISTINGS_QUERY_KEY });
			void askForPushPermission("listing");
		},
	});
}
