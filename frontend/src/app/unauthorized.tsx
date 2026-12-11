"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useT } from "next-i18next/client";

export default function Unauthorized() {
	const { t } = useT();
	const pathname = usePathname();
	// With the query, like AuthLink, so e.g. an open edit form comes back after logging in
	const params = new URLSearchParams(useSearchParams().toString());
	params.delete("toast");
	const query = params.toString();
	const target = query ? `${pathname}?${query}` : pathname;

	return (
		<div>
			<h1>{t("common.unauthorized.title")}</h1>
			<p>
				{t("common.unauthorized.before")}{" "}
				<Link href={`/login?redirect=${encodeURIComponent(target)}`}>
					{t("common.unauthorized.link")}
				</Link>
				{t("common.unauthorized.after")}
			</p>
		</div>
	);
}
