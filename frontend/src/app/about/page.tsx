import { ExternalLinkIcon, QuoteIcon } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { Fragment } from "react";

import { getT } from "@/lib/i18n.server";

export async function generateMetadata(): Promise<Metadata> {
	const { t } = await getT();
	return { title: t("nav.about") };
}

const TEAM = [
	{ name: "Marco", github: "https://github.com/marcoh-dev" },
	{ name: "Simon", github: "https://github.com/SimonNancekievill" },
	{ name: "Maria", github: "https://github.com/maria-traut" },
];

const STANZA_KEYS = [
	"about.poem.stanza1",
	"about.poem.stanza2",
	"about.poem.stanza3",
	"about.poem.stanza4",
] as const;

const PRIVACY_KEYS = [
	"about.privacy.location",
	"about.privacy.tracking",
	"about.privacy.passwords",
	"about.privacy.deleteAccount",
] as const;

export default async function About() {
	const { t } = await getT();

	return (
		<div className="mx-auto max-w-prose">
			<h1 className="mb-2 text-h2">{t("about.title")}</h1>
			<section className="space-y-2 text-body-small font-light">
				<ul className="flex flex-wrap gap-x-6">
					{TEAM.map(({ name, github }) => (
						<li key={name}>
							<a
								href={github}
								target="_blank"
								rel="noopener noreferrer"
								className="inline-flex items-center gap-1.5 no-underline hover:underline"
							>
								<Image src="/icon.svg" alt="" width={16} height={14} />
								{name}
								<ExternalLinkIcon aria-hidden="true" className="size-3" />
								<span className="sr-only">{t("common.openInNewTab")}</span>
							</a>
						</li>
					))}
				</ul>
				<figure className="relative mt-4 w-fit rounded-lg bg-muted/50 px-4 py-6 sm:px-7">
					<blockquote className="space-y-2 leading-relaxed italic">
						<QuoteIcon
							aria-hidden="true"
							className="absolute -top-2.5 left-4 size-5 fill-current text-border sm:left-7"
						/>
						{STANZA_KEYS.map((key) => (
							<p key={key}>
								{t(key)
									.split("\n")
									.map((line, index) => (
										<Fragment key={line}>
											{index > 0 && <br />}
											{line}
										</Fragment>
									))}
							</p>
						))}
						<QuoteIcon
							aria-hidden="true"
							className="absolute right-4 -bottom-2.5 size-5 rotate-180 fill-current text-border sm:right-7"
						/>
					</blockquote>
					<figcaption className="mt-4 text-right not-italic">
						{t("about.poem.author")}
					</figcaption>
				</figure>
			</section>
			<section className="mt-8">
				<h2 className="mb-2 font-medium">{t("about.sources.title")}</h2>
				<p className="text-body-small">
					{t("about.sources.before")}{" "}
					<a
						href="https://www.geonames.org/"
						target="_blank"
						rel="noopener noreferrer"
						className="underline"
						// eslint-disable-next-line i18next/no-literal-string -- a name, the same in every language
					>
						GeoNames
					</a>{" "}
					{t("about.sources.license")}{" "}
					<a
						href="https://creativecommons.org/licenses/by/4.0/deed.de"
						target="_blank"
						rel="noopener noreferrer"
						className="underline"
						// eslint-disable-next-line i18next/no-literal-string -- a license name, the same in every language
					>
						CC BY 4.0
					</a>
					{t("about.sources.after")}
				</p>
			</section>
			<section className="mt-8">
				<h2 className="mb-2 font-medium">{t("about.privacy.title")}</h2>
				<ul className="list-disc space-y-1 pl-5 text-body-small">
					{PRIVACY_KEYS.map((key) => (
						<li key={key}>{t(key)}</li>
					))}
				</ul>
			</section>
		</div>
	);
}
