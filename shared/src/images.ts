/**
 * The full address of a listing image: uploaded photos come as a path on the backend
 * (`/images/<id>`), images hosted elsewhere as a full URL.
 */
export function resolveImageUrl(url: string, apiUrl: string): string {
	return url.startsWith("/") ? `${apiUrl}${url}` : url;
}
