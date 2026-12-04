import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

// Stops `next dev` and `next build` with a clear message when a variable is missing or invalid
import "./src/env";

export default function nextConfig(phase: string): NextConfig {
	// Uploaded photos come from the backend, which runs on http://localhost in development
	const isDev = phase === PHASE_DEVELOPMENT_SERVER;

	return {
		transpilePackages: ["@food-swap/shared"],
		reactCompiler: true,
		experimental: { authInterrupts: true },
		images: {
			remotePatterns: [
				{
					protocol: "https",
					hostname: "*",
				},
				...(isDev ? [{ protocol: "http" as const, hostname: "localhost" }] : []),
			],
			dangerouslyAllowLocalIP: isDev,
		},
	};
}
