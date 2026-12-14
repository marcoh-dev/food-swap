import type { Place } from "@food-swap/shared/types";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, View } from "react-native";

import { ListingForm } from "@/components/listings/ListingForm";
import { RequireLogin } from "@/components/RequireLogin";
import { useCreateListing } from "@/hooks/useCreateListing";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useThemeColor } from "@/hooks/useThemeColor";

const EMPTY_VALUES = {
	title: "",
	description: "",
	placeId: "",
	categoryId: "",
	tagIds: [],
	endDate: "",
};

export default function NewListing() {
	return (
		<RequireLogin>
			<NewListingContent />
		</RequireLogin>
	);
}

function NewListingContent() {
	const { data: user, isLoading, failureCount } = useCurrentUser();
	const mutedForeground = useThemeColor("--muted-foreground");

	// Only during the first try: when it fails or the app is offline, the form opens right away,
	// without the place, instead of waiting for the retries
	if (isLoading && failureCount === 0) {
		return (
			<View className="flex-1 items-center justify-center bg-background">
				<ActivityIndicator size="large" color={mutedForeground} />
			</View>
		);
	}

	// Mounted after the first try, so the form starts with the profile's place, like on the web
	return <NewListingForm initialPlace={user?.place ?? null} />;
}

function NewListingForm({ initialPlace }: { initialPlace: Place | null }) {
	const { t } = useTranslation();
	const router = useRouter();
	const createListing = useCreateListing();

	return (
		<ListingForm
			defaultValues={{ ...EMPTY_VALUES, placeId: initialPlace?.id ?? "" }}
			defaultPlace={initialPlace}
			submitLabel={t("listings.form.create")}
			discardTitle={t("listings.form.discardNew.title")}
			discardMessage={t("listings.form.discardNew.message")}
			errorMessage={t("listings.form.createError")}
			// Resolves once the photos are uploaded too, so the detail page shows them
			onSubmit={async (values, photos) => {
				// All of them are new local files here
				const uris = photos.map((photo) => photo.uri);
				return (await createListing.mutateAsync({ values, photos: uris })).listing;
			}}
			isSaving={createListing.isPending}
			isError={createListing.isError}
			onSaved={(listing) => {
				router.back();
				router.push(`/listings/${listing.id}`);
			}}
		/>
	);
}
