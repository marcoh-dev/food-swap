import { z } from "zod";

import { t } from "../i18n.ts";
import { isReservedName } from "../reservedNames.ts";

/**
 * Letters (incl. ä, ö, ü, ß), digits, "_", "." and "-": no lookalike letters from other scripts
 * (e.g. a Cyrillic "А" in "Аdmin").
 */
export const USERNAME_PATTERN = /^[A-Za-z0-9äöüÄÖÜß_.-]+$/;

// Limits of a new account
export const USERNAME_MIN_LENGTH = 5;
export const USERNAME_MAX_LENGTH = 20;
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 64;

/** What a password must contain besides its length; the backend checks the same patterns. */
export const PASSWORD_PATTERNS = {
	uppercase: /[A-Z]/,
	lowercase: /[a-z]/,
	digit: /[0-9]/,
	specialCharacter: /[^A-Za-z0-9]/,
};

/** Long enough for e.g. "Gemüsegarten Familie Müller", short enough for chat headers and lists. */
export const PROFILE_NAME_MAX_LENGTH = 40;

/** Shown below the username field when registering: the rules of `registrationSchema`. */
export const USERNAME_HINT = t("auth.username.hint", {
	min: USERNAME_MIN_LENGTH,
	max: USERNAME_MAX_LENGTH,
});

/**
 * Shown below the password field when registering: the rules of `registrationSchema`. The
 * maximum is left out, hardly anyone reaches it, and the error message names it.
 */
export const PASSWORD_HINT = t("auth.password.hint", { min: PASSWORD_MIN_LENGTH });

/** Shown below the profile name field: it's optional, and what others see without one. */
export const PROFILE_NAME_HINT = t("profile.name.hint");

export const loginSchema = z.object({
	username: z.string().trim().min(1, t("auth.username.required")),
	password: z.string().min(1, t("auth.password.required")),
});

export const registrationSchema = z.object({
	username: z
		.string()
		.trim()
		.min(1, { error: t("auth.username.required"), abort: true })
		.min(USERNAME_MIN_LENGTH, t("auth.username.tooShort", { min: USERNAME_MIN_LENGTH }))
		.max(USERNAME_MAX_LENGTH, t("auth.username.tooLong", { max: USERNAME_MAX_LENGTH }))
		.regex(USERNAME_PATTERN, t("auth.username.invalidCharacters"))
		.refine((username) => !isReservedName(username), t("auth.username.unavailable")),
	password: z
		.string()
		.min(PASSWORD_MIN_LENGTH, t("auth.password.tooShort", { min: PASSWORD_MIN_LENGTH }))
		.max(PASSWORD_MAX_LENGTH, t("auth.password.tooLong", { max: PASSWORD_MAX_LENGTH }))
		.regex(PASSWORD_PATTERNS.uppercase, t("auth.password.uppercase"))
		.regex(PASSWORD_PATTERNS.lowercase, t("auth.password.lowercase"))
		.regex(PASSWORD_PATTERNS.digit, t("auth.password.digit"))
		.regex(PASSWORD_PATTERNS.specialCharacter, t("auth.password.specialCharacter")),
});

export const profileSchema = z
	.object({
		// Optional: an empty name is saved as null, and the apps show the username instead
		name: z
			.string()
			.trim()
			.max(
				PROFILE_NAME_MAX_LENGTH,
				t("profile.name.tooLong", { max: PROFILE_NAME_MAX_LENGTH }),
			)
			.refine((name) => name === "" || !isReservedName(name), t("profile.name.unavailable")),
		placeId: z.string(),
		placeQuery: z.string(),
	})
	.refine((values) => values.placeId !== "" || values.placeQuery.trim() === "", {
		error: t("places.missing"),
		path: ["placeId"],
	});

export type LoginValues = z.infer<typeof loginSchema>;
export type RegistrationValues = z.infer<typeof registrationSchema>;
export type ProfileValues = z.infer<typeof profileSchema>;
