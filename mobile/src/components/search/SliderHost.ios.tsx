import { Host } from "@expo/ui";
import type { ReactNode } from "react";

import { useThemeColor } from "@/hooks/useThemeColor";

/** iOS: the wrapper that native sliders need, in our primary colour. */
export function SliderHost({ children }: { children: ReactNode }) {
	const primary = useThemeColor("--primary");

	return (
		<Host matchContents={{ vertical: true }} seedColor={primary}>
			{children}
		</Host>
	);
}
