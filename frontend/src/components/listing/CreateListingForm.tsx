"use client";

import type { ListingFormValues } from "@food-swap/shared/schemas/listing";
import type { Category, Place, Tag } from "@food-swap/shared/types";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useT } from "next-i18next/client";

import { createListingAction } from "@/app/actions";
import { showToast } from "@/components/shared/Toast";
import { Button } from "@/components/ui/button";
import { saveListingPhotos } from "@/lib/listingPhotos";
import type { FormPhoto } from "@/lib/photos";

import ListingForm from "./ListingForm";

type Props = {
	categories: Category[];
	tags: Tag[];
	defaultPlace?: Place | null;
};

export default function CreateListingForm({ categories, tags, defaultPlace }: Props) {
	const { t } = useT();
	const router = useRouter();

	async function handleCreate(values: ListingFormValues, photos: FormPhoto[]) {
		const { listingId, ...result } = await createListingAction(values);
		if (!listingId) return result;

		// The listing exists either way; missing photos can be added when editing it
		if (!(await saveListingPhotos(listingId, photos))) showToast("listing-photo-error");
		router.push(`/listings/${listingId}?toast=listing-created`);
		return {};
	}

	return (
		<ListingForm
			action={handleCreate}
			categories={categories}
			tags={tags}
			defaultPlace={defaultPlace}
			twoColumns
		>
			<Button variant="ghost" asChild className="w-full rounded-lg px-3 py-2 lg:w-auto">
				<Link href="/me">{t("common.cancel")}</Link>
			</Button>
		</ListingForm>
	);
}
