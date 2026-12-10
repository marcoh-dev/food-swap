import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";
import i18next from "eslint-plugin-i18next";
import jsxA11y from "eslint-plugin-jsx-a11y";

export default defineConfig([
	...nextVitals,
	...nextTs,
	prettier,
	{
		languageOptions: { parserOptions: { jsxPragma: null } },
		rules: {
			...jsxA11y.flatConfigs.recommended.rules,
			"import/order": [
				"error",
				{
					groups: [["builtin", "external"], "internal", ["parent", "sibling", "index"]],
					pathGroups: [{ pattern: "@/**", group: "internal" }],
					"newlines-between": "always",
					alphabetize: { order: "asc", caseInsensitive: true },
					named: true,
				},
			],
			"import/no-duplicates": "error",
			"no-restricted-imports": [
				"error",
				{ patterns: [{ regex: "(^|/)\\.\\./", message: 'Use "@/…" instead of "../".' }] },
			],
			"react/jsx-uses-react": "off",
			"@typescript-eslint/no-explicit-any": "error",
			"@typescript-eslint/no-unused-vars": [
				"error",
				{ vars: "all", args: "none", ignoreRestSiblings: true, caughtErrors: "all" },
			],
		},
	},
	{
		files: ["src/components/ui/**"],
		rules: {
			"jsx-a11y/click-events-have-key-events": "off",
			"jsx-a11y/no-noninteractive-element-interactions": "off",
		},
	},
	// UI texts come from the shared locales (README "UI texts"): text in JSX and in label props
	{
		files: ["src/**/*.tsx"],
		ignores: ["**/*.test.tsx", "src/test/**"],
		plugins: { i18next },
		rules: {
			"i18next/no-literal-string": "error",
			"no-restricted-syntax": [
				"error",
				{
					selector:
						"JSXAttribute[name.name=/^(aria-label|aria-description|alt|title|placeholder|label|description|message|emptyText|submitLabel|accessibilityLabel|accessibilityHint)$/] > Literal[value=/[A-Za-zÄÖÜäöüß]/]",
					message: "Use a text from the shared locales (t) instead of a literal.",
				},
			],
		},
	},
	globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);
