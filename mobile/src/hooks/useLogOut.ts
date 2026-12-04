import { useMutation } from "@tanstack/react-query";

import { useAuth } from "@/components/AuthProvider";
import { showToast } from "@/lib/toast";

/** Logs out on this device; a mutation like `useLogoutEverywhere`, so both show their toast the same way. */
export function useLogOut() {
	const { logOut } = useAuth();

	return useMutation({
		mutationFn: logOut,
		onSuccess: () => showToast("logged-out"),
	});
}
