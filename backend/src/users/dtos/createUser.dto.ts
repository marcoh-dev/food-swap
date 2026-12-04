import {
	PASSWORD_MAX_LENGTH,
	PASSWORD_MIN_LENGTH,
	PASSWORD_PATTERNS,
	PROFILE_NAME_MAX_LENGTH,
	USERNAME_MAX_LENGTH,
	USERNAME_MIN_LENGTH,
	USERNAME_PATTERN,
} from "@food-swap/shared/schemas/user";
import { Transform } from "class-transformer";
import { IsOptional, IsString, Matches, MaxLength, MinLength } from "class-validator";

import { trimString } from "../../common/utils/trim-string.ts";

export class CreateUserDto {
	@IsString()
	@MinLength(USERNAME_MIN_LENGTH)
	@MaxLength(USERNAME_MAX_LENGTH)
	@Transform(trimString)
	@Matches(USERNAME_PATTERN, {
		message: "Username may only contain letters, digits, _ . and -",
	})
	username!: string;

	@IsString()
	@MinLength(PASSWORD_MIN_LENGTH)
	@MaxLength(PASSWORD_MAX_LENGTH)
	@Transform(trimString)
	@Matches(PASSWORD_PATTERNS.uppercase, {
		message: "Password must contain at least one uppercase letter",
	})
	@Matches(PASSWORD_PATTERNS.lowercase, {
		message: "Password must contain at least one lowercase letter",
	})
	@Matches(PASSWORD_PATTERNS.digit, {
		message: "Password must contain at least one number",
	})
	@Matches(PASSWORD_PATTERNS.specialCharacter, {
		message: "Password must contain at least one special character",
	})
	password!: string;

	@IsOptional()
	@IsString()
	@MaxLength(PROFILE_NAME_MAX_LENGTH)
	@Transform(trimString)
	name?: string | null;
}
