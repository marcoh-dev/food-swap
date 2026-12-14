"use client";
import { usePathname } from "next/navigation";
import { useT } from "next-i18next/client";

import { SkipLink } from "@/components/shared/SkipLink";

export function PageSkipLink() {
	const { t } = useT();
	const pathname = usePathname();

	if (pathname === "/listings") {
		return <SkipLink href="#results">{t("nav.skipToResults")}</SkipLink>;
	}
	if (pathname.startsWith("/listings/") && pathname !== "/listings/new") {
		return <SkipLink href="#listing-image">{t("nav.skipToListing")}</SkipLink>;
	}
	return null;
}
