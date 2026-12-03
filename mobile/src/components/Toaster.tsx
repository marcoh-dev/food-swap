import { SymbolView } from "expo-symbols";
import { Toaster as SonnerToaster } from "sonner-native";

import { useThemeColor } from "@/hooks/useThemeColor";

const ICON_SIZE = 16;

/** Toasts at the top, styled like the web's on phones (popover colours, border, radius 10). */
export function Toaster() {
	const popover = useThemeColor("--popover");
	const popoverForeground = useThemeColor("--popover-foreground");
	const border = useThemeColor("--border");
	const primary = useThemeColor("--primary");
	const foreground = useThemeColor("--foreground");
	const destructive = useThemeColor("--destructive");

	return (
		<SonnerToaster
			position="top-center"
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
						name={{ ios: "xmark.octagon", android: "dangerous" }}
						size={ICON_SIZE}
						tintColor={destructive}
					/>
				),
			}}
			toastOptions={{
				style: {
					backgroundColor: popover,
					borderColor: border,
					borderWidth: 1,
					borderRadius: 10,
				},
				toastContentStyle: { gap: 8 },
				titleStyle: {
					color: popoverForeground,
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
