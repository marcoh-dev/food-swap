import type { ListingResponse, ListingStatus } from "@food-swap/shared/types";
import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Alert, View } from "react-native";

import { ListingStatusMenu } from "@/components/listings/ListingStatusMenu";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useDeleteListing } from "@/hooks/useDeleteListing";
import { useIsOnline } from "@/hooks/useIsOnline";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useUpdateListingStatus } from "@/hooks/useUpdateListingStatus";
import { HOME_ROUTE } from "@/lib/routes";

// Offline, TanStack would pause the request until the app is online again, so it isn't started
const OFFLINE_MESSAGE = "Du bist offline. Versuche es noch mal, wenn du wieder online bist.";

type Props = {
	listing: ListingResponse;
};

/** "Bearbeiten", the status menu and deleting, on the detail page of the owner's own listing. */
export function ListingOwnerActions({ listing }: Props) {
	const router = useRouter();
	const isOnline = useIsOnline();
	const updateStatus = useUpdateListingStatus();
	const deleteListing = useDeleteListing();
	const secondaryForeground = useThemeColor("--secondary-foreground");
	const [errorMessage, setErrorMessage] = useState<string | null>(null);

	function changeStatus(status: ListingStatus) {
		if (!isOnline) {
			setErrorMessage(OFFLINE_MESSAGE);
			return;
		}

		setErrorMessage(null);
		// On success the hook updates the detail page and the lists
		updateStatus.mutate(
			{ id: listing.id, status },
			{
				onError: () =>
					setErrorMessage(
						"Der Status konnte nicht geändert werden. Bitte versuche es später noch mal.",
					),
			},
		);
	}

	function confirmDelete() {
		Alert.alert(
			"Angebot wirklich löschen?",
			"Dieser Schritt kann nicht rückgängig gemacht werden.",
			[
				{ text: "Abbrechen", style: "cancel" },
				{ text: "Endgültig löschen", style: "destructive", onPress: remove },
			],
		);
	}

	function remove() {
		if (!isOnline) {
			setErrorMessage(OFFLINE_MESSAGE);
			return;
		}

		setErrorMessage(null);
		deleteListing.mutate(listing.id, {
			// Opened by a link, there may be no screen below to go back to
			onSuccess: () => (router.canGoBack() ? router.back() : router.dismissTo(HOME_ROUTE)),
			onError: () => setErrorMessage("Das Angebot konnte nicht gelöscht werden."),
		});
	}

	return (
		<View className="gap-3">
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
					<Text>Bearbeiten</Text>
				</Button>
				<ListingStatusMenu
					status={listing.status}
					onStatusChange={changeStatus}
					onDelete={confirmDelete}
					// Not twice at once; after deleting the screen closes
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
