import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
	resolve: {
		alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
	},
	// Component tests choose jsdom per file with a "@vitest-environment jsdom" comment
	test: { setupFiles: ["./vitest.setup.ts"] },
});
