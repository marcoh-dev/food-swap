"use client";

import { isToastKey, type ToastKey, toastMessages } from "@food-swap/shared/toasts";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";

/** Shows one of the toastMessages; the key as id keeps it from showing twice. */
export function showToast(key: ToastKey) {
	const { type, message } = toastMessages[key];
	toast[type](message, { id: key });
}

export default function Toast() {
	const searchParams = useSearchParams();
	const pathname = usePathname();
	const router = useRouter();

	const toastKey = searchParams.get("toast");

	useEffect(() => {
		if (!toastKey || !isToastKey(toastKey)) {
			return;
		}

		showToast(toastKey);

		const remainingParams = new URLSearchParams(searchParams.toString());
		remainingParams.delete("toast");
		const query = remainingParams.toString();
		router.replace(query ? `${pathname}?${query}` : pathname);
	}, [toastKey, pathname, router, searchParams]);

	return null;
}
