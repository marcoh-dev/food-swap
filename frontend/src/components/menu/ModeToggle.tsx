// components/ui/mode-toggle.tsx
"use client";

import { Moon, Sun, SunMoon } from "lucide-react";
import { useT } from "next-i18next/client";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

const emptySubscribe = () => () => {};

const themeOptions = [
	{ value: "system", label: "nav.theme.system", icon: SunMoon },
	{ value: "light", label: "nav.theme.light", icon: Sun },
	{ value: "dark", label: "nav.theme.dark", icon: Moon },
] as const;

export function ModeToggle() {
	const { t } = useT();
	const { theme, setTheme } = useTheme();

	// theme ist erst im Browser bekannt → verhindert Hydration-Mismatch
	const mounted = useSyncExternalStore(
		emptySubscribe,
		() => true,
		() => false,
	);

	return (
		<div className="flex items-center justify-between">
			<span className="text-body">{t("nav.theme.label")}</span>
			<ToggleGroup
				type="single"
				variant="outline"
				value={mounted ? theme : undefined}
				onValueChange={(value) => {
					if (value) setTheme(value);
				}}
				aria-label={t("nav.theme.select")}
			>
				{themeOptions.map(({ value, label, icon: Icon }) => (
					<ToggleGroupItem
						key={value}
						value={value}
						aria-label={t(label)}
						title={t(label)}
					>
						<Icon className="h-[1.2rem] w-[1.2rem]" />
					</ToggleGroupItem>
				))}
			</ToggleGroup>
		</div>
	);
}
