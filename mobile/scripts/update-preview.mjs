import { execFileSync } from "node:child_process";

function run(command, args) {
	return execFileSync(command, args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
}

function fail(message) {
	console.error(message);
	process.exit(1);
}

// The update contains the working tree, and the preview build talks to the live backend, which
// deploys from main
if (run("git", ["branch", "--show-current"]).trim() !== "main") {
	fail("Publish preview updates from main only.");
}
if (run("git", ["status", "--porcelain"]).trim() !== "") {
	fail("There are uncommitted changes; they would be part of the update.");
}

const { runtimeVersion } = JSON.parse(
	run("pnpm", ["exec", "expo-updates", "runtimeversion:resolve", "--platform", "android"]),
);
const [build] = JSON.parse(
	run("eas", [
		"build:list",
		"--channel",
		"preview",
		"--platform",
		"android",
		"--status",
		"finished",
		"--limit",
		"1",
		"--json",
		"--non-interactive",
	]),
);

// An update only reaches builds with the same runtime version; with a different one it's
// published without an error but never loaded
if (build?.runtime?.version !== runtimeVersion) {
	fail(
		`The runtime version ${runtimeVersion} doesn't match the latest preview build ` +
			`${build?.id} (${build?.runtime?.version}).\n` +
			"Something native changed (or mobile/google-services.json is missing or different): " +
			"this needs a new preview build, not an update.",
	);
}

console.log(`Runtime version matches the preview build ${build.id}, publishing the update.`);
execFileSync(
	"eas",
	[
		"update",
		"--channel",
		"preview",
		"--environment",
		"preview",
		"--platform",
		"android",
		...process.argv.slice(2),
	],
	{ stdio: "inherit" },
);
