import type { CurrentUser, User } from "@food-swap/shared/types";
import { cache } from "react";

import { env } from "@/env";

import { fetchAPI } from "./fetchAPI";

export async function getUserById(id: string): Promise<User | null> {
	const response = await fetchAPI(env.NEXT_PUBLIC_FOODSWAP_API_URL + `/users/${id}`);

	// 404: no such user, 400: malformed ID; both show the not-found page
	if (response.status === 404 || response.status === 400) return null;
	if (!response.ok) throw new Error(`getUserById failed: ${response.status}`);

	const userData = await response.json();
	return userData;
}

/** Asked once per request, however many components need it (layout, page, every listing card) */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
	const response = await fetchAPI(env.NEXT_PUBLIC_FOODSWAP_API_URL + `/auth/me`, {
		cache: "no-store",
	});

	if (response.status === 401) return null;
	if (!response.ok) throw new Error(`getCurrentUser failed: ${response.status}`);

	return response.json();
});

export async function updateUser(
	id: string,
	data: { name: string; placeId: string | null },
): Promise<User | null> {
	const response = await fetchAPI(env.NEXT_PUBLIC_FOODSWAP_API_URL + `/users/${id}`, {
		method: "PATCH",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(data),
	});

	if (response.status === 404) return null;

	if (!response.ok) {
		throw new Error(`Failed to update user: ${response.status}`);
	}

	const updatedUser: User = await response.json();
	return updatedUser;
}

export async function deleteUser(id: string): Promise<boolean> {
	const response = await fetchAPI(env.NEXT_PUBLIC_FOODSWAP_API_URL + `/users/${id}`, {
		method: "DELETE",
	});

	if (response.status === 404) return false;

	if (!response.ok) {
		throw new Error(`Failed to delete user: ${response.status}`);
	}

	return true;
}
