import {
	PASSWORD_MAX_LENGTH,
	PASSWORD_MIN_LENGTH,
	PROFILE_NAME_MAX_LENGTH,
	USERNAME_MAX_LENGTH,
	USERNAME_MIN_LENGTH,
} from "@food-swap/shared/schemas/user";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";

import { CreateUserDto } from "./createUser.dto.ts";

const errorsFor = async (property: string, values: Record<string, unknown>) => {
	const dto = plainToInstance(CreateUserDto, {
		username: "tomate",
		password: "Tomate123!",
		...values,
	});
	const errors = await validate(dto);
	return errors.filter((error) => error.property === property);
};

const usernameErrors = (username: string) => errorsFor("username", { username });
// Upper and lower case, a digit and a special character, filled up to the length
const passwordErrors = (length: number) =>
	errorsFor("password", { password: "Aa1!".padEnd(length, "a") });
const nameErrors = (name: string) => errorsFor("name", { name });

describe("CreateUserDto", () => {
	it("accepts lengths up to the limits from shared and rejects one more or less", async () => {
		expect(await usernameErrors("a".repeat(USERNAME_MIN_LENGTH))).toHaveLength(0);
		expect(await usernameErrors("a".repeat(USERNAME_MIN_LENGTH - 1))).toHaveLength(1);
		expect(await usernameErrors("a".repeat(USERNAME_MAX_LENGTH))).toHaveLength(0);
		expect(await usernameErrors("a".repeat(USERNAME_MAX_LENGTH + 1))).toHaveLength(1);
		expect(await passwordErrors(PASSWORD_MIN_LENGTH)).toHaveLength(0);
		expect(await passwordErrors(PASSWORD_MIN_LENGTH - 1)).toHaveLength(1);
		expect(await passwordErrors(PASSWORD_MAX_LENGTH)).toHaveLength(0);
		expect(await passwordErrors(PASSWORD_MAX_LENGTH + 1)).toHaveLength(1);
		expect(await nameErrors("a".repeat(PROFILE_NAME_MAX_LENGTH))).toHaveLength(0);
		expect(await nameErrors("a".repeat(PROFILE_NAME_MAX_LENGTH + 1))).toHaveLength(1);
	});

	it("rejects passwords without an upper or lower case letter, a digit or a special character", async () => {
		for (const password of ["tomate123!", "TOMATE123!", "Tomatensalat!", "Tomate1234"]) {
			expect(await errorsFor("password", { password })).toHaveLength(1);
		}
	});

	it("allows letters with umlauts, digits, _ . and -", async () => {
		expect(await usernameErrors("Jürgen_K.-92")).toHaveLength(0);
	});

	it("rejects spaces and letters from other scripts", async () => {
		expect(await usernameErrors("Anna Maria")).toHaveLength(1);
		expect(await usernameErrors("Аdmin")).toHaveLength(1);
	});
});
