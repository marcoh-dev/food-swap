import type { Place } from "./place.types.ts";

export type UserCredentials = {
	username: string;
	password: string;
};

export type User = {
	id: string;
	username: string;
	name: string | null;
	createdAt: string;
	place?: Place | null;
};

export type CurrentUser = Omit<User, "createdAt">;
