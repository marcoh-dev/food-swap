import { formatDate } from "@food-swap/shared/dates";
import { formatPlace } from "@food-swap/shared/places";
import {
	PROFILE_NAME_HINT,
	profileSchema,
	type ProfileValues,
} from "@food-swap/shared/schemas/user";
import type { CurrentUser, Place, User } from "@food-swap/shared/types";
import { Stack, usePreventRemove, useRouter } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Alert, Keyboard, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { z } from "zod";

import { HeaderSubmitButton } from "@/components/HeaderSubmitButton";
import { OfflineBanner } from "@/components/OfflineBanner";
import { PlacePicker } from "@/components/PlacePicker";
import { RequireLogin } from "@/components/RequireLogin";
import { ServerErrorNotice } from "@/components/ServerErrorNotice";
import { TextField } from "@/components/TextField";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useDeleteAccount } from "@/hooks/useDeleteAccount";
import { useFirstErrorFocus } from "@/hooks/useFirstErrorFocus";
import { useIsOnline } from "@/hooks/useIsOnline";
import { useThemeColor } from "@/hooks/useThemeColor";
import { useUpdateProfile } from "@/hooks/useUpdateProfile";
import { useUser } from "@/hooks/useUser";

type FieldErrors = Partial<Record<keyof ProfileValues, string[]>>;

export default function ProfileEdit() {
	return (
		<RequireLogin>
			<ProfileEditContent />
		</RequireLogin>
	);
}

function ProfileEditContent() {
	const { data: user } = useCurrentUser();
	const { data: profile } = useUser(user?.id);
	const mutedForeground = useThemeColor("--muted-foreground");

	if (!user || !profile) {
		return (
			<View className="flex-1 items-center justify-center bg-background">
				<ActivityIndicator size="large" color={mutedForeground} />
			</View>
		);
	}

	// Mounted only with loaded data, so the form starts with the saved values
	return <ProfileEditForm user={user} profile={profile} />;
}

function ProfileEditForm({ user, profile }: { user: CurrentUser; profile: User }) {
	const { t } = useTranslation();
	const labels = { name: t("profile.name.label"), placeId: t("places.label") };
	const router = useRouter();
	const isOnline = useIsOnline();
	const updateProfile = useUpdateProfile(user.id);
	const [name, setName] = useState(profile.name ?? "");
	const [place, setPlace] = useState<Place | null>(user.place ?? null);
	const [placeQuery, setPlaceQuery] = useState(initialPlaceQuery(user));
	const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
	const { scrollProps, fieldProps, inputRef, focusFirstError } = useFirstErrorFocus(labels);
	const deleteAccount = useDeleteAccount({ onDeleted: leave });
	const hasChanges = name !== (profile.name ?? "") || placeQuery !== initialPlaceQuery(user);
	// Set when the screen may close (saved, account deleted, changes discarded)
	const [isLeaving, setIsLeaving] = useState(false);

	// Closing with X, the iOS swipe or Android back asks first when something was changed
	const disablePrevention = usePreventRemove(hasChanges && !isLeaving, ({ repeat }) => {
		Alert.alert(t("common.discardChanges.title"), t("common.discardChanges.message"), [
			{ text: t("common.keepEditing"), style: "cancel" },
			{
				text: t("common.discard"),
				style: "destructive",
				onPress: () => {
					setIsLeaving(true);
					// Turns the prevention off and closes the screen
					repeat();
				},
			},
		]);
	});

	// After saving or deleting the account, close without asking
	function leave() {
		setIsLeaving(true);
		disablePrevention();
		router.back();
	}

	function handleSubmit() {
		// The same rules as the save button, which the keyboard's done key bypasses
		if (!isOnline || !hasChanges || updateProfile.isPending) return;

		const result = profileSchema.safeParse({ name, placeId: place?.id ?? "", placeQuery });
		if (!result.success) {
			const errors = z.flattenError(result.error).fieldErrors;
			setFieldErrors(errors);
			focusFirstError((name) => errors[name]?.[0]);
			return;
		}

		updateProfile.mutate(
			{ name: result.data.name, placeId: result.data.placeId || null },
			{ onSuccess: leave },
		);
	}

	function confirmDeleteAccount() {
		Alert.alert(t("profile.delete.title"), t("profile.delete.message"), [
			{ text: t("common.cancel"), style: "cancel" },
			{
				text: t("profile.delete.confirm"),
				style: "destructive",
				onPress: () => deleteAccount.mutate(user.id),
			},
		]);
	}

	return (
		<View className="flex-1 bg-background">
			{/* In the header, so it's always reachable (not under the keyboard or the place results) */}
			<Stack.Screen
				options={{
					headerRight: () => (
						<HeaderSubmitButton
							onPress={handleSubmit}
							disabled={!isOnline || !hasChanges}
							busy={updateProfile.isPending}
						/>
					),
				}}
			/>
			<KeyboardAwareScrollView
				{...scrollProps}
				className="flex-1 bg-background"
				contentContainerClassName="gap-4 p-6"
				contentInsetAdjustmentBehavior="automatic"
				keyboardShouldPersistTaps="handled"
				bottomOffset={160}
			>
				{isOnline && updateProfile.isError && (
					<ServerErrorNotice message={t("profile.saveError")} />
				)}
				<View className="flex-row gap-3">
					<View className="flex-1" accessible>
						<Text variant="muted">{t("profile.username")}</Text>
						<Text className="text-body-small">{profile.username}</Text>
					</View>
					<View className="flex-1" accessible>
						<Text variant="muted">{t("profile.registeredSince")}</Text>
						<Text className="text-body-small">{formatDate(profile.createdAt)}</Text>
					</View>
				</View>
				<View {...fieldProps("name")}>
					<TextField
						ref={inputRef("name")}
						label={labels.name}
						description={PROFILE_NAME_HINT}
						placeholder={t("profile.name.placeholder")}
						value={name}
						onChangeText={(value) => {
							setName(value);
							setFieldErrors((previous) => ({ ...previous, name: undefined }));
						}}
						error={fieldErrors.name?.[0]}
						returnKeyType="done"
						onSubmitEditing={handleSubmit}
					/>
				</View>
				<View {...fieldProps("placeId")}>
					<PlacePicker
						ref={inputRef("placeId")}
						query={placeQuery}
						selectedPlace={place}
						description={t("profile.placeHint")}
						error={fieldErrors.placeId?.[0]}
						onQueryChange={(value) => {
							setPlaceQuery(value);
							setPlace(null);
							setFieldErrors((previous) => ({ ...previous, placeId: undefined }));
						}}
						onSelect={(selected) => {
							setPlace(selected);
							setPlaceQuery(formatPlace(selected));
							setFieldErrors((previous) => ({ ...previous, placeId: undefined }));
							Keyboard.dismiss();
						}}
					/>
				</View>
				<View className="mt-10 gap-2 border-t border-border pt-4">
					<View className="flex-row items-center justify-between gap-3">
						<Text variant="muted" className="flex-1">
							{t("profile.delete.leave")}
						</Text>
						<Button
							variant="ghost"
							size="sm"
							// The text in line with the line above; the padding stays for the pressed background
							className="-mr-3"
							disabled={!isOnline || deleteAccount.isPending}
							onPress={confirmDeleteAccount}
						>
							<Text>{t("profile.delete.button")}</Text>
						</Button>
					</View>
					{deleteAccount.isError && (
						<Text className="text-destructive">{t("profile.delete.error")}</Text>
					)}
				</View>
			</KeyboardAwareScrollView>
			<OfflineBanner header="opaque" />
		</View>
	);
}

function initialPlaceQuery(user: CurrentUser) {
	return user.place ? formatPlace(user.place) : "";
}
