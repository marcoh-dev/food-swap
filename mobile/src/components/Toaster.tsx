import { useSegments } from "expo-router";
import { SymbolView } from "expo-symbols";
import type { ReactNode } from "react";
import { Platform, StyleSheet, useColorScheme } from "react-native";
import { useReanimatedKeyboardAnimation } from "react-native-keyboard-controller";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FullWindowOverlay } from "react-native-screens";
import { Toaster as SonnerToaster } from "sonner-native";

import { useThemeColor } from "@/hooks/useThemeColor";

const ICON_SIZE = 16;
// Native tabs don't report their height
const TAB_BAR_HEIGHT = Platform.select({ ios: 49, default: 80 });
const GAP = 16;

/** How far above the screen's bottom edge toasts sit without a keyboard: above the tab bar or the safe area. */
function useToastOffset() {
	const segments = useSegments();
	const insets = useSafeAreaInsets();
	const tabBar = segments[0] === "(tabs)" ? TAB_BAR_HEIGHT : 0;
	return insets.bottom + tabBar + GAP;
}

/**
 * Moves the toasts up with the keyboard, frame by frame like `KeyboardAwareView`; sonner-native's
 * `offset` would only jump. On iOS it keeps sonner-native's default overlay, so toasts stay above modals.
 */
function KeyboardOverlay({ children }: { children: ReactNode }) {
	// Negative while the keyboard is open
	const { height } = useReanimatedKeyboardAnimation();
	const offset = useToastOffset();

	const style = useAnimatedStyle(() => ({
		transform: [{ translateY: -Math.max(-height.value + GAP - offset, 0) }],
	}));

	const content = (
		<Animated.View style={[StyleSheet.absoluteFill, { pointerEvents: "box-none" }, style]}>
			{children}
		</Animated.View>
	);
	return Platform.OS === "ios" ? <FullWindowOverlay>{content}</FullWindowOverlay> : content;
}

/** Light toasts at the bottom in light and dark mode, with the web's font and radius 10. */
export function Toaster() {
	// Light in both modes: the light page colours in light mode, the swapped ones in dark mode
	const isDark = useColorScheme() === "dark";
	const popover = useThemeColor("--popover");
	const popoverForeground = useThemeColor("--popover-foreground");
	const pageBackground = useThemeColor("--background");
	const pageForeground = useThemeColor("--foreground");
	const border = useThemeColor("--border");
	const background = isDark ? pageForeground : popover;
	const foreground = isDark ? pageBackground : popoverForeground;
	const primary = useThemeColor("--primary");
	const offset = useToastOffset();

	return (
		<SonnerToaster
			position="bottom-center"
			offset={offset}
			ToasterOverlayWrapper={KeyboardOverlay}
			duration={4000}
			icons={{
				success: (
					<SymbolView
						name={{ ios: "checkmark.circle", android: "check_circle" }}
						size={ICON_SIZE}
						tintColor={primary}
					/>
				),
				info: (
					<SymbolView
						name={{ ios: "info.circle", android: "info" }}
						size={ICON_SIZE}
						tintColor={foreground}
					/>
				),
				warning: (
					<SymbolView
						name={{ ios: "exclamationmark.triangle", android: "warning" }}
						size={ICON_SIZE}
						tintColor={foreground}
					/>
				),
				error: (
					<SymbolView
						name={{ ios: "exclamationmark.circle", android: "error" }}
						size={ICON_SIZE}
						tintColor={foreground}
					/>
				),
			}}
			toastOptions={{
				style: {
					backgroundColor: background,
					borderColor: isDark ? background : border,
					borderWidth: 1,
					borderRadius: 10,
					// Lifts the light toast off the light page
					boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
				},
				toastContentStyle: { gap: 8 },
				titleStyle: {
					color: foreground,
					fontFamily: "Geist_500Medium",
					// The weight is in the font; the default 600 would make the platform fake a bolder one
					fontWeight: "normal",
					fontSize: 14,
					lineHeight: 20,
				},
			}}
		/>
	);
}
