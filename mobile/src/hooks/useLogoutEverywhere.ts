import { useMutation } from "@tanstack/react-query";

import { logoutEverywhere } from "@/api/auth";
import { useAuth } from "@/components/AuthProvider";
import { showToast } from "@/lib/toast";

export function useLogoutEverywhere() {
	const { logOut } = useAuth();

	return useMutation({
		mutationFn: logoutEverywhere,
		onSuccess: async () => {
			await logOut();
			showToast("logged-out-everywhere");
		},
	});
}
