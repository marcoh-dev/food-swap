/**
 * How long an access token is valid. Short, because access tokens can't be revoked; the apps
 * renew them with the refresh token. The web's access cookie ends a minute earlier.
 */
export const ACCESS_TOKEN_MINUTES = 15;

/**
 * How long a login lasts without being used: the backend lets a refresh token expire after this
 * many days, and the web keeps the refresh cookie just as long. The backend's push cleanup uses
 * the same value, so a device whose login expired gets no more pushes.
 */
export const REFRESH_TOKEN_DAYS = 30;
