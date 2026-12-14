import { formatPlace } from "@food-swap/shared/places";
import type { Place } from "@food-swap/shared/types";
import { SymbolView } from "expo-symbols";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import {
	AccessibilityInfo,
	ActivityIndicator,
	Linking,
	Pressable,
	type TextInputInstance,
	View,
} from "react-native";

import { TextField } from "@/components/TextField";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useCurrentPlace } from "@/hooks/useCurrentPlace";
import { useIsOnline } from "@/hooks/useIsOnline";
import { MIN_PLACE_QUERY_LENGTH, usePlaceSearch } from "@/hooks/usePlaceSearch";
import { useThemeColor } from "@/hooks/useThemeColor";
import { cn } from "@/lib/utils";

type Props = {
	query: string;
	selectedPlace: Place | null;
	description?: string;
	error?: string;
	onQueryChange: (query: string) => void;
	onSelect: (place: Place) => void;
	/** The search input, e.g. to focus it when the place has an error. */
	ref?: (input: TextInputInstance | null) => void;
};

function placeRegion(place: Place) {
	return place.county.startsWith(place.state) ? place.county : `${place.county}, ${place.state}`;
}

export function PlacePicker({
	query,
	selectedPlace,
	description,
	error,
	onQueryChange,
	onSelect,
	ref,
}: Props) {
	const { t } = useTranslation();
	const mutedForeground = useThemeColor("--muted-foreground");
	const inputRef = useRef<TextInputInstance | null>(null);
	const isOnline = useIsOnline();
	const location = useCurrentPlace(onSelect);
	const locationError =
		location.error === "blocked"
			? t("places.locationBlocked")
			: location.error === "failed"
				? t("places.locationFailed")
				: null;
	const { search, isOutdated, dimResults } = usePlaceSearch(query, { enabled: !selectedPlace });
	const canSearch = !selectedPlace && query.trim().length >= MIN_PLACE_QUERY_LENGTH;
	const places = search.data ?? [];

	useEffect(() => {
		if (locationError) AccessibilityInfo.announceForAccessibility(locationError);
	}, [locationError]);

	// Typing, clearing or picking a result replaces the current location
	function changeQuery(value: string) {
		location.reset();
		onQueryChange(value);
	}

	let results;
	if (search.isError) {
		results = <Text variant="muted">{t("places.loadError")}</Text>;
	} else if (places.length > 0) {
		// Results for an earlier text stay visible, so the list doesn't jump while typing; dimmed
		// when the new ones take a while
		results = (
			<View
				className={cn(
					"overflow-hidden rounded-md border border-border",
					dimResults && "opacity-50",
				)}
			>
				{places.map((place, index) => (
					<Pressable
						key={place.id}
						onPress={() => {
							location.reset();
							onSelect(place);
						}}
						accessibilityRole="button"
						className={cn(
							"px-3 py-2 active:bg-accent",
							index > 0 && "border-t border-border",
						)}
					>
						<Text>{formatPlace(place)}</Text>
						<Text variant="muted">{placeRegion(place)}</Text>
					</Pressable>
				))}
			</View>
		);
	} else if (search.fetchStatus === "paused") {
		// Offline, TanStack pauses the search and continues it once back online
		results = <Text variant="muted">{t("places.searchOffline")}</Text>;
	} else if (search.isPending || isOutdated) {
		// "Nothing found" only for the current text, not for an earlier one
		results = <ActivityIndicator color={mutedForeground} />;
	} else {
		results = <Text variant="muted">{t("places.noneFound")}</Text>;
	}

	// The results come right below the field, before its description
	return (
		<TextField
			label={t("places.label")}
			description={canSearch ? undefined : description}
			placeholder={t("places.placeholder")}
			ref={(input) => {
				inputRef.current = input;
				ref?.(input);
			}}
			value={query}
			onChangeText={changeQuery}
			// Room for the clear and location buttons
			className={query ? "pr-20" : "pr-10"}
			error={error}
			autoCorrect={false}
			autoComplete="off"
			icon={
				<SymbolView
					name={{ ios: "mappin.and.ellipse", android: "location_on" }}
					size={16}
					tintColor={mutedForeground}
				/>
			}
			accessory={
				<View className="flex-row">
					{query ? (
						<Pressable
							onPress={() => {
								changeQuery("");
								// Ready to type a new place right away (iOS would otherwise leave the field)
								inputRef.current?.focus();
							}}
							accessibilityRole="button"
							accessibilityLabel={t("places.clear")}
							hitSlop={{ top: 8, bottom: 8 }}
							className="h-10 w-10 items-center justify-center"
						>
							<SymbolView
								name={{ ios: "xmark.circle.fill", android: "cancel" }}
								size={18}
								tintColor={mutedForeground}
							/>
						</Pressable>
					) : null}
					<Pressable
						onPress={() => void location.locate()}
						disabled={!isOnline || location.isLocating}
						accessibilityRole="button"
						accessibilityLabel={t("places.useLocation")}
						accessibilityState={{ disabled: !isOnline, busy: location.isLocating }}
						hitSlop={{ top: 8, bottom: 8, right: 8 }}
						className={cn(
							"h-10 w-10 items-center justify-center",
							!isOnline && "opacity-50",
						)}
					>
						{location.isLocating ? (
							<ActivityIndicator size="small" color={mutedForeground} />
						) : (
							<SymbolView
								name={{ ios: "location", android: "my_location" }}
								size={18}
								tintColor={mutedForeground}
							/>
						)}
					</Pressable>
				</View>
			}
		>
			{canSearch && results}
			{locationError ? (
				<View className="items-start gap-2">
					<Text className="text-body-small text-destructive">{locationError}</Text>
					{location.error === "blocked" ? (
						<Button
							variant="outline"
							size="sm"
							onPress={() => void Linking.openSettings()}
						>
							<Text>{t("common.openSettings")}</Text>
						</Button>
					) : null}
				</View>
			) : null}
		</TextField>
	);
}
