/**
 * Makes `%` and `_` in a search term match themselves in ILIKE instead of acting as wildcards
 * (backslash is Postgres's default escape character).
 */
export function escapeLike(term: string) {
	return term.replace(/[\\%_]/g, "\\$&");
}
