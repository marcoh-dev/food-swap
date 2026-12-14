import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { isAuthenticated } from "@/app/actions";
import CreateListingForm from "@/components/listing/CreateListingForm";
import { getCategories } from "@/lib/categories.service";
import { getT } from "@/lib/i18n.server";
import { getTags } from "@/lib/tags.service";
import { getCurrentUser } from "@/lib/users.service";

export async function generateMetadata(): Promise<Metadata> {
	const { t } = await getT();
	return { title: t("listings.form.newTitle") };
}

export default async function NewListingPage() {
	const { t } = await getT();
	const isLoggedIn = await isAuthenticated();
	if (!isLoggedIn) {
		redirect("/login?redirect=/listings/new");
	}

	const [categories, tags, currentUser] = await Promise.all([
		getCategories(),
		getTags(),
		getCurrentUser(),
	]);

	return (
		<>
			<h1 className="mb-4">{t("listings.form.newHeading")}</h1>
			<div className="w-full max-w-2xl rounded-xl border bg-card p-4 lg:max-w-4xl">
				<CreateListingForm
					categories={categories}
					tags={tags}
					defaultPlace={currentUser?.place}
				/>
			</div>
		</>
	);
}
