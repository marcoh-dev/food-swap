import { Geist_400Regular } from "@expo-google-fonts/geist/400Regular";
import { Geist_500Medium } from "@expo-google-fonts/geist/500Medium";
import { Geist_600SemiBold } from "@expo-google-fonts/geist/600SemiBold";
import { Geist_700Bold } from "@expo-google-fonts/geist/700Bold";
import { InstrumentSerif_400Regular } from "@expo-google-fonts/instrument-serif/400Regular";
import { PortalHost } from "@rn-primitives/portal";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { NavigationBar } from "expo-navigation-bar";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useTranslation } from "react-i18next";
import { useColorScheme } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { syncAppFocus } from "@/api/appFocus";
import { syncOnlineStatus } from "@/api/onlineStatus";
import { isNotFoundError, isUnauthorizedError } from "@/api/request";
import { AuthProvider } from "@/components/AuthProvider";
import { ChatSocketConnector } from "@/components/ChatSocketConnector";
import { CloseButton } from "@/components/CloseButton";
import { EnvError } from "@/components/EnvError";
import { NotificationTapHandler } from "@/components/NotificationTapHandler";
import { Toaster } from "@/components/Toaster";
import { envError } from "@/env";
import { useThemeColor } from "@/hooks/useThemeColor";
import "@/lib/i18n";
import { setUpNotifications } from "@/lib/pushNotifications";
import { restoreThemePreference } from "@/lib/themePreference";
import "@/global.css";

const MAX_RETRIES = 3;
const STALE_TIME = 5 * 60 * 1000;

const queryClient = new QueryClient({
	defaultOptions: {
		queries: {
			staleTime: STALE_TIME,
			retry: (failureCount, error) =>
				!isNotFoundError(error) &&
				!isUnauthorizedError(error) &&
				failureCount < MAX_RETRIES,
		},
	},
});

syncAppFocus();
syncOnlineStatus();
setUpNotifications();
restoreThemePreference();

export default function RootLayout() {
	const { t } = useTranslation();
	const isDark = useColorScheme() === "dark";
	const baseTheme = isDark ? DarkTheme : DefaultTheme;
	const background = useThemeColor("--background");
	const foreground = useThemeColor("--foreground");
	const border = useThemeColor("--border");
	const tabActive = useThemeColor("--tab-active");
	const [fontsLoaded, fontError] = useFonts({
		Geist_400Regular,
		Geist_500Medium,
		Geist_600SemiBold,
		Geist_700Bold,
		InstrumentSerif_400Regular,
	});

	const theme = {
		...baseTheme,
		colors: {
			...baseTheme.colors,
			primary: tabActive ?? baseTheme.colors.primary,
			background: background ?? baseTheme.colors.background,
			card: background ?? baseTheme.colors.card,
			text: foreground ?? baseTheme.colors.text,
			border: border ?? baseTheme.colors.border,
		},
	};

	if (!fontsLoaded && !fontError) {
		return null;
	}

	return (
		<GestureHandlerRootView style={{ flex: 1 }}>
			<QueryClientProvider client={queryClient}>
				<ThemeProvider value={theme}>
					<SafeAreaProvider>
						{/* The app is edge to edge (Expo SDK 58); without these, the provider adds its own
					    bars at the top and bottom on Android */}
						<KeyboardProvider
							statusBarTranslucent
							navigationBarTranslucent
							preserveEdgeToEdge
						>
							<StatusBar style="auto" />
							<NavigationBar style="auto" />
							{envError ? (
								<EnvError message={envError} />
							) : (
								<AuthProvider>
									<ChatSocketConnector />
									<Stack screenOptions={{ headerShown: false }}>
										<Stack.Screen
											name="listings/[id]"
											options={{
												headerShown: true,
												title: t("listings.detail.title"),
												headerBackButtonDisplayMode: "minimal",
												// Not transparent: on iOS, opening the native status menu moved the content under a
												// transparent header
												headerTransparent: false,
											}}
										/>
										<Stack.Screen
											name="users/[id]"
											options={{
												headerShown: true,
												title: t("profile.title"),
												headerBackButtonDisplayMode: "minimal",
											}}
										/>
										<Stack.Screen
											name="search-results"
											options={{
												headerShown: true,
												title: t("listings.search.resultsTitle"),
												headerBackButtonDisplayMode: "minimal",
											}}
										/>
										<Stack.Screen
											name="settings/index"
											options={{
												headerShown: true,
												title: t("profile.settings.title"),
												headerBackButtonDisplayMode: "minimal",
												headerTransparent: false,
												headerShadowVisible: false,
											}}
										/>
										<Stack.Screen
											name="chats/[id]"
											options={{
												headerShown: true,
												title: t("chats.chat"),
												headerBackButtonDisplayMode: "minimal",
												// Android: next to the back button like Android messengers; iOS centres it
												headerTitleAlign: "left",
												// Not transparent: the inverted message list can't move its content below a
												// transparent header the way other scroll views do
												headerTransparent: false,
											}}
										/>
										<Stack.Screen
											name="login"
											options={{
												presentation: "modal",
												headerShown: true,
												title: t("auth.login.title"),
												headerLeft: () => <CloseButton />,
											}}
										/>
										<Stack.Screen
											name="registration"
											options={{
												presentation: "modal",
												headerShown: true,
												title: t("auth.registration.title"),
												headerLeft: () => <CloseButton />,
											}}
										/>
										<Stack.Screen
											name="search"
											options={{
												presentation: "modal",
												headerShown: true,
												title: t("listings.search.title"),
												headerLeft: () => <CloseButton />,
												// Not transparent: the keyboard-aware scroll view sets its own insets, so iOS no longer
												// keeps the content below a transparent header
												headerTransparent: false,
											}}
										/>
										<Stack.Screen
											name="listings/new"
											options={{
												presentation: "modal",
												headerShown: true,
												title: t("listings.form.newTitle"),
												headerLeft: () => <CloseButton />,
												// Not transparent: on iOS, focusing a field scrolled it under a transparent header
												headerTransparent: false,
											}}
										/>
										<Stack.Screen
											name="listings/[id]/edit"
											options={{
												presentation: "modal",
												headerShown: true,
												title: t("listings.form.editTitle"),
												headerLeft: () => <CloseButton />,
												// Not transparent: on iOS, focusing a field scrolled it under a transparent header
												headerTransparent: false,
											}}
										/>
										<Stack.Screen
											name="profile/edit"
											options={{
												presentation: "modal",
												headerShown: true,
												title: t("profile.settings.personalInfo"),
												headerLeft: () => <CloseButton />,
												// Not transparent: on iOS, focusing a field scrolled it under a transparent header
												headerTransparent: false,
											}}
										/>
										<Stack.Screen
											name="settings/permissions"
											options={{
												presentation: "modal",
												headerShown: true,
												title: t("profile.settings.permissions.title"),
												headerLeft: () => <CloseButton />,
												headerTransparent: false,
											}}
										/>
										<Stack.Screen
											name="settings/design"
											options={{
												presentation: "modal",
												headerShown: true,
												title: t("profile.settings.design.title"),
												headerLeft: () => <CloseButton />,
												headerTransparent: false,
											}}
										/>
									</Stack>
									<NotificationTapHandler />
								</AuthProvider>
							)}
							<PortalHost />
							<Toaster />
						</KeyboardProvider>
					</SafeAreaProvider>
				</ThemeProvider>
			</QueryClientProvider>
		</GestureHandlerRootView>
	);
}
