import { getBerlinDay } from "@food-swap/shared/dates";
import type { ListingResponse } from "@food-swap/shared/types";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, View } from "react-native";
import { z } from "zod";

import { isNotFoundError } from "@/api/request";
import { ListingForm } from "@/components/listings/ListingForm";
import { OfflineBanner } from "@/components/OfflineBanner";
import { RequireLogin } from "@/components/RequireLogin";
import { ServerErrorNotice } from "@/components/ServerErrorNotice";
import { StateScreen } from "@/components/StateScreen";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useIsOnline } from "@/hooks/useIsOnline";
import { useListing } from "@/hooks/useListing";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useUpdateListing } from "@/hooks/useUpdateListing";
import { listingImageUrl } from "@/lib/listing";

export default function EditListing() {
	return (
		<RequireLogin>
			<EditListingContent />
		</RequireLogin>
	);
}

function EditListingContent() {
	const { t } = useTranslation();
	const { id } = useLocalSearchParams<{ id: string }>();
	// Invalid IDs would get a 400 from the backend, which is retried like a server error
	const isValidId = z.uuid().safeParse(id).success;
	const { data: user } = useCurrentUser();
	const {
		data: listing,
		error,
		isError,
		isFetching,
		isPlaceholderData,
		refetch,
	} = useListing(id, { enabled: isValidId });
	const isOnline = useIsOnline();
	const mutedForeground = useThemeColor("--muted-foreground");

	if (!isValidId || isNotFoundError(error)) {
		return <NotEditable message={t("listings.notFound.text")} />;
	}

	// Waits for the listing itself, not the one from the offers list, so the form starts with the
	// current values; and for the user, so the owner check below doesn't flash up
	if (!listing || isPlaceholderData || !user) {
		return (
			<View className="flex-1 bg-background">
				<StateScreen>
					{isOnline && isError ? (
						<ServerErrorNotice message={t("listings.detail.loadError")}>
							<Button
								variant="outline"
								className="self-start"
								disabled={isFetching}
								onPress={() => void refetch()}
							>
								<Text>{t("common.retry")}</Text>
							</Button>
						</ServerErrorNotice>
					) : (
						<View className="flex-1 items-center justify-center">
							<ActivityIndicator size="large" color={mutedForeground} />
						</View>
					)}
				</StateScreen>
				<OfflineBanner header="opaque" />
			</View>
		);
	}

	// Normally only owners get here (the button is only shown to them), but the route can also be
	// opened by a link; the backend would reject the save anyway
	if (listing.owner.id !== user.id) {
		return <NotEditable message={t("listings.form.notOwner")} />;
	}

	// Mounted only with the loaded listing, so the form starts with its values
	return <EditListingForm listing={listing} />;
}

function EditListingForm({ listing }: { listing: ListingResponse }) {
	const { t } = useTranslation();
	const router = useRouter();
	const updateListing = useUpdateListing();
	const originalEndDate = getBerlinDay(new Date(listing.endDate));

	return (
		<ListingForm
			defaultValues={{
				title: listing.title,
				description: listing.description,
				placeId: listing.place.id,
				categoryId: listing.category.id,
				type: listing.type,
				tagIds: listing.tags.map((tag) => tag.id),
				endDate: originalEndDate,
			}}
			defaultPlace={listing.place}
			defaultPhotos={listing.images.map((image) => ({
				uri: listingImageUrl(image),
				imageId: image.id,
			}))}
			// The end date may already be in the past; it can stay as long as it isn't changed
			originalEndDate={originalEndDate}
			submitLabel={t("common.save")}
			discardTitle={t("listings.form.discardChanges.title")}
			discardMessage={t("listings.form.discardChanges.message")}
			errorMessage={t("listings.form.saveError")}
			// Resolves once the photos are saved too, so the detail page shows them
			onSubmit={async (values, photos) => {
				const input = { id: listing.id, values, originalEndDate, photos };
				return (await updateListing.mutateAsync(input)).listing;
			}}
			isSaving={updateListing.isPending}
			isError={updateListing.isError}
			// The hook has already updated the detail page and the lists
			onSaved={() => router.back()}
		/>
	);
}

function NotEditable({ message }: { message: string }) {
	const { t } = useTranslation();
	const router = useRouter();

	return (
		<StateScreen>
			<Text variant="h2">{t("listings.form.notEditable")}</Text>
			<Text variant="muted">{message}</Text>
			<Button className="self-start" onPress={() => router.back()}>
				<Text>{t("common.close")}</Text>
			</Button>
		</StateScreen>
	);
}
