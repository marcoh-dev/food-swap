import type { ListingResponse, ListingStatus } from "@food-swap/shared/types";
import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, View } from "react-native";

import { ListingStatusMenu } from "@/components/listings/ListingStatusMenu";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useDeleteListing } from "@/hooks/useDeleteListing";
import { useIsOnline } from "@/hooks/useIsOnline";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useUpdateListingStatus } from "@/hooks/useUpdateListingStatus";

// Offline, TanStack would pause the request until the app is online again, so it isn't started
type Props = {
	listing: ListingResponse;
	/** After deleting, e.g. leaving the detail page; in a list, the listing simply disappears */
	onDeleted?: () => void;
};

/**
 * "Bearbeiten", the status menu and deleting of the owner's own listing: on its detail page and
 * in the owner's list.
 */
export function ListingOwnerActions({ listing, onDeleted }: Props) {
	const { t } = useTranslation();
	const router = useRouter();
	const isOnline = useIsOnline();
	const updateStatus = useUpdateListingStatus();
	const deleteListing = useDeleteListing();
	const secondaryForeground = useThemeColor("--secondary-foreground");
	const [errorMessage, setErrorMessage] = useState<string | null>(null);

	function changeStatus(status: ListingStatus) {
		if (!isOnline) {
			setErrorMessage(t("common.offline"));
			return;
		}

		setErrorMessage(null);
		// On success the hook updates the detail page and the lists
		updateStatus.mutate(
			{ id: listing.id, status },
			{
				onError: () => setErrorMessage(t("listings.owner.statusError")),
			},
		);
	}

	function confirmDelete() {
		Alert.alert(t("listings.owner.deleteQuestion"), t("listings.owner.deleteText"), [
			{ text: t("common.cancel"), style: "cancel" },
			{ text: t("listings.owner.deleteConfirm"), style: "destructive", onPress: remove },
		]);
	}

	function remove() {
		if (!isOnline) {
			setErrorMessage(t("common.offline"));
			return;
		}

		setErrorMessage(null);
		deleteListing.mutate(listing.id, {
			onSuccess: () => onDeleted?.(),
			onError: () => setErrorMessage(t("listings.owner.deleteError")),
		});
	}

	return (
		<View className="mt-3 gap-3">
			<View className="flex-row gap-2">
				<Button
					variant="secondary"
					onPress={() => router.push(`/listings/${listing.id}/edit`)}
				>
					<SymbolView
						name={{ ios: "pencil", android: "edit" }}
						size={16}
						tintColor={secondaryForeground}
					/>
					<Text>{t("listings.owner.edit")}</Text>
				</Button>
				<ListingStatusMenu
					status={listing.status}
					onStatusChange={changeStatus}
					onDelete={confirmDelete}
					// Not twice at once, and not while deleting
					disabled={updateStatus.isPending || deleteListing.isPending}
				/>
			</View>
			{errorMessage && (
				<Text accessibilityRole="alert" className="text-destructive">
					{errorMessage}
				</Text>
			)}
		</View>
	);
}
