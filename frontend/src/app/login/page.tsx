import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { UserLogin } from "@/components/user/UserLogin";
import { getT } from "@/lib/i18n.server";
import { getRedirectTarget } from "@/lib/redirectTarget";
import { getCurrentUser } from "@/lib/users.service";

export async function generateMetadata(): Promise<Metadata> {
	const { t } = await getT();
	return { title: t("auth.login.title") };
}

export default async function Login({ searchParams }: PageProps<"/login">) {
	const { redirect: target } = await searchParams;

	// Already logged in, e.g. here or in another tab (AuthSync): go on to where the user wanted to go
	if (await getCurrentUser().catch(() => null)) redirect(getRedirectTarget(target));

	const { t } = await getT();

	return (
		<div className="mx-auto w-full max-w-md">
			<h1>{t("auth.login.heading")}</h1>
			<UserLogin redirectTo={typeof target === "string" ? target : undefined} />
		</div>
	);
}
