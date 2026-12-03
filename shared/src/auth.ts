/**
 * How long a login lasts without being used: the backend lets a refresh token expire after this
 * many days, and the web keeps the refresh cookie just as long. The backend's push cleanup uses
 * the same value, so a device whose login expired gets no more pushes.
 */
export const REFRESH_TOKEN_DAYS = 30;
