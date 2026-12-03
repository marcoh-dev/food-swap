import { escapeLike } from "./escape-like.ts";

describe("escapeLike", () => {
	it("escapes the wildcards", () => {
		// "50%_Rabatt" only finds that text, not "50" followed by anything
		expect(escapeLike("50%_Rabatt")).toBe("50\\%\\_Rabatt");
	});

	it("escapes the escape character itself", () => {
		// A backslash in the term is searched as a backslash
		expect(escapeLike("a\\b")).toBe("a\\\\b");
	});

	it("leaves other text unchanged", () => {
		expect(escapeLike("Brot vom Bäcker")).toBe("Brot vom Bäcker");
	});
});
