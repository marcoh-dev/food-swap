import { ArrowLeftIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { getT } from "@/lib/i18n.server";

export async function generateMetadata(): Promise<Metadata> {
	const { t } = await getT();
	return { title: t("common.pageNotFound.title") };
}

export default async function NotFound() {
	const { t } = await getT();

	return (
		<div>
			<h1>{t("common.pageNotFound.title")}</h1>
			<p>{t("common.pageNotFound.text")}</p>
			<Link href="/listings" className="inline-flex items-center gap-1">
				<ArrowLeftIcon className="size-4" />
				{t("listings.notFound.back")}
			</Link>
		</div>
	);
}
