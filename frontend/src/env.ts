import { z } from "zod";

const envSchema = z.object({
	NEXT_PUBLIC_FOODSWAP_API_URL: z.url({ protocol: /^https?$/ }),
	// Without it, the web doesn't offer push notifications; an empty value counts as missing
	NEXT_PUBLIC_VAPID_PUBLIC_KEY: z
		.string()
		.optional()
		.transform((key) => key || undefined),
});

// Each one by its full name: Next only puts NEXT_PUBLIC_ variables into the browser code where
// they're written out like this
const result = envSchema.safeParse({
	NEXT_PUBLIC_FOODSWAP_API_URL: process.env.NEXT_PUBLIC_FOODSWAP_API_URL,
	NEXT_PUBLIC_VAPID_PUBLIC_KEY: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
});

if (!result.success) {
	throw new Error(
		`Invalid environment variables in frontend/.env:\n${z.prettifyError(result.error)}`,
	);
}

/** The web's environment variables, checked when the web starts or is built (next.config.ts). */
export const env = result.data;
