import type { ExpoConfig } from "expo/config";

import common from "../shared/src/locales/de/common.json";

// The EAS project under the Expo organization "food-swap" (created with `eas init`)
const EAS_PROJECT_ID = "84d9576c-2448-4203-b493-eb74284527e9";

// The development build is a separate app ("FoodSwap Dev", plum icon), so it can sit next to the
// preview build on one phone. eas.json sets APP_VARIANT for the development profile
const IS_DEV_VARIANT = process.env.APP_VARIANT === "development";
const APP_ID = IS_DEV_VARIANT ? "dev.marcoh.foodswap.dev" : "dev.marcoh.foodswap";
const ICON = IS_DEV_VARIANT ? "./assets/images/icon-dev.png" : "./assets/images/icon.png";
const ICON_FOREGROUND = IS_DEV_VARIANT
	? "./assets/images/android-icon-foreground-dev.png"
	: "./assets/images/android-icon-foreground.png";

const config: ExpoConfig = {
	name: IS_DEV_VARIANT ? `${common.appName} Dev` : common.appName,
	slug: "food-swap",
	owner: "food-swap",
	version: "1.0.0",
	// EAS Update: an update only reaches builds with the same native part (fingerprint)
	runtimeVersion: { policy: "fingerprint" },
	updates: { url: `https://u.expo.dev/${EAS_PROJECT_ID}` },
	orientation: "portrait",
	icon: ICON,
	scheme: "foodswap",
	userInterfaceStyle: "automatic",
	ios: {
		icon: "./assets/expo.icon",
		bundleIdentifier: APP_ID,
	},
	android: {
		adaptiveIcon: {
			// The light theme's background (shared/theme.css), like the web icons
			backgroundColor: "#f7f3eb",
			foregroundImage: ICON_FOREGROUND,
			backgroundImage: "./assets/images/android-icon-background.png",
			monochromeImage: "./assets/images/android-icon-monochrome.png",
		},
		predictiveBackGestureEnabled: false,
		package: APP_ID,
		// Links the app to the Firebase project for push (FCM). Not in the repo (it's public): EAS
		// builds get it from the file variable GOOGLE_SERVICES_JSON, local builds read the
		// git-ignored copy next to this file
		googleServicesFile: process.env.GOOGLE_SERVICES_JSON ?? "./google-services.json",
	},
	web: {
		favicon: "./assets/images/favicon.png",
	},
	plugins: [
		"expo-router",
		[
			"expo-splash-screen",
			{
				backgroundColor: "#f7f3eb",
				image: ICON_FOREGROUND,
				imageWidth: 300,
				// The dark theme's background (shared/theme.css)
				dark: {
					backgroundColor: "#1a282e",
					image: ICON_FOREGROUND,
				},
			},
		],
		"expo-secure-store",
		[
			"expo-notifications",
			{
				// White silhouette for the status bar, tinted with the accent colour (shared/theme.css)
				icon: "./assets/images/notification-icon.png",
				color: "#ad242f",
				// The channel the backend sends to (CHAT_CHANNEL_ID)
				defaultChannel: "chat-messages",
			},
		],
		// No grey contrast layer behind Android's 3-button navigation, so the tab bar shows through
		["expo-navigation-bar", { enforceContrast: false }],
		// Location, photos and camera for upcoming features (#178, #169, #170). Location has its iOS
		// text already; the ones for photos and camera come with the iOS app (#277). No microphone, we
		// don't record videos
		[
			"expo-location",
			{ locationWhenInUsePermission: `${common.appName} zeigt dir Angebote in deiner Nähe.` },
		],
		["expo-image-picker", { microphonePermission: false }],
		// Map view (#179): MapLibre with OpenFreeMap tiles, no API key needed
		"@maplibre/maplibre-react-native",
	],
	experiments: {
		typedRoutes: true,
		reactCompiler: true,
	},
	extra: {
		eas: { projectId: EAS_PROJECT_ID },
	},
};

export default config;
