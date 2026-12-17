import { Host } from "@expo/ui/jetpack-compose";
import type { ReactNode } from "react";

import { useThemeColor } from "@/hooks/useThemeColor";

// Our theme colours are all hex values, which colorOverrides asks for
type HexColor = `#${string}` | undefined;

/**
 * Android: the wrapper that native sliders need. A seedColor would only be mixed into new shades,
 * so our own colours replace the two that the slider uses.
 */
export function SliderHost({ children }: { children: ReactNode }) {
	const primary = useThemeColor("--primary") as HexColor;
	const border = useThemeColor("--border") as HexColor;

	return (
		<Host
			matchContents={{ vertical: true }}
			// primary: the thumb and the line before it; secondaryContainer: the line after it
			colorOverrides={{ primary, secondaryContainer: border }}
		>
			{children}
		</Host>
	);
}
