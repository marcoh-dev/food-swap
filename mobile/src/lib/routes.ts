export const HOME_ROUTE = "/listings";

/** Where the login and registration lead after success: the tabs and screens that need an account. */
export const LOGIN_REDIRECTS = ["/favorites", "/listings/new", "/chats", "/me"] as const;

export type LoginRedirect = (typeof LOGIN_REDIRECTS)[number];

export function isLoginRedirect(value: unknown): value is LoginRedirect {
	return LOGIN_REDIRECTS.some((route) => route === value);
}
