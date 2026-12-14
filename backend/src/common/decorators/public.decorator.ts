import { SetMetadata } from "@nestjs/common";

export const IS_PUBLIC_KEY = "isPublic";
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

export const IS_OPTIONAL_AUTH_KEY = "isOptionalAuth";
/**
 * Public, but reads the login when a token is sent, e.g. to show owners more than others. A sent
 * token must be valid: an expired one fails with 401, so clients renew it instead of silently
 * getting the logged-out answer.
 */
export const OptionalAuth = () => SetMetadata(IS_OPTIONAL_AUTH_KEY, true);
