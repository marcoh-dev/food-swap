"use client";

import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { useT } from "next-i18next/client";

export default function NotFound() {
	const { t } = useT();

	return (
		<div>
			<h1>{t("listings.notFound.title")}</h1>
			<p>{t("listings.notFound.text")}</p>
			<Link href="/listings" className="inline-flex items-center gap-1">
				<ArrowLeftIcon className="size-4" />
				{t("listings.notFound.back")}
			</Link>
		</div>
	);
}
