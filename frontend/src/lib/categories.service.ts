import type { Category } from "@food-swap/shared/types";

import { env } from "@/env";

export async function getCategories(): Promise<Category[]> {
	const res = await fetch(`${env.NEXT_PUBLIC_FOODSWAP_API_URL}/categories`, {
		next: { revalidate: 3600 },
	});
	if (!res.ok) throw new Error(`getCategories failed: ${res.status}`);
	return res.json();
}
