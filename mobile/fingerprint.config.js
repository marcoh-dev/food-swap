const { SourceSkips } = require("expo/fingerprint");

/**
 * The app's runtime version for EAS Update is a fingerprint of its native part. The default
 * ("balanced") skips plus all package.json scripts: scripts never change the native app, so
 * editing one mustn't stop updates from reaching existing builds.
 * @type {import("expo/fingerprint").Config}
 */
module.exports = {
	sourceSkips:
		SourceSkips.ExpoConfigVersions |
		SourceSkips.ExpoConfigRuntimeVersionIfString |
		SourceSkips.EasJson |
		SourceSkips.Easignore |
		SourceSkips.AutolinkingConfigPaths |
		SourceSkips.PackageJsonScriptsAll,
};
