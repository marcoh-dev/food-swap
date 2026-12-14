import { Spinner } from "@/components/ui/spinner";
import { getT } from "@/lib/i18n.server";

export default async function Loading() {
	const { t } = await getT();

	return (
		<p className="flex items-center gap-2">
			{t("listings.nearbyLoading")}
			<Spinner />
		</p>
	);
}
