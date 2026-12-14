import {
	PASSWORD_HINT,
	registrationSchema,
	type RegistrationValues,
	USERNAME_HINT,
} from "@food-swap/shared/schemas/user";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { AccessibilityInfo, ScrollView, View } from "react-native";
import { z } from "zod";

import { isConflictError, isRateLimitedError } from "@/api/request";
import { AuthSwitchLink } from "@/components/AuthSwitchLink";
import { OfflineBanner } from "@/components/OfflineBanner";
import { PasswordField } from "@/components/PasswordField";
import { ServerErrorNotice } from "@/components/ServerErrorNotice";
import { TextField } from "@/components/TextField";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useFirstErrorFocus } from "@/hooks/useFirstErrorFocus";
import { useIsOnline } from "@/hooks/useIsOnline";
import { useRegister } from "@/hooks/useRegister";
import { isLoginRedirect } from "@/lib/routes";

type FieldErrors = Partial<Record<keyof RegistrationValues, string[]>>;

export default function Registration() {
	const { t } = useTranslation();
	const router = useRouter();
	const { redirect } = useLocalSearchParams();
	const registration = useRegister();
	const isOnline = useIsOnline();
	const [values, setValues] = useState<RegistrationValues>({ username: "", password: "" });
	const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
	const { scrollProps, fieldProps, inputRef, focusFirstError } = useFirstErrorFocus({
		username: t("auth.username.label"),
		password: t("auth.password.label"),
	});

	// A taken username belongs to its field; too many attempts get a text below the fields;
	// anything else shows the server error notice
	const usernameError = isConflictError(registration.error)
		? t("auth.username.unavailable")
		: fieldErrors.username?.[0];
	const rateLimited = isRateLimitedError(registration.error);
	const serverError =
		registration.isError && !rateLimited && !isConflictError(registration.error);

	useEffect(() => {
		if (rateLimited)
			AccessibilityInfo.announceForAccessibility(t("auth.registration.rateLimited"));
	}, [rateLimited, t]);

	function update(field: keyof RegistrationValues, value: string) {
		setValues((previous) => ({ ...previous, [field]: value }));
		setFieldErrors((previous) => ({ ...previous, [field]: undefined }));
		if (registration.isError) {
			registration.reset();
		}
	}

	function handleSubmit() {
		if (!isOnline) {
			return;
		}

		const result = registrationSchema.safeParse(values);
		if (!result.success) {
			const errors = z.flattenError(result.error).fieldErrors;
			setFieldErrors(errors);
			focusFirstError((name) => errors[name]?.[0]);
			return;
		}

		registration.mutate(result.data, {
			onSuccess: () => {
				router.back();
				if (isLoginRedirect(redirect)) {
					router.navigate(redirect);
				}
			},
			onError: (error) => {
				if (isConflictError(error)) {
					focusFirstError((name) =>
						name === "username" ? t("auth.username.unavailable") : undefined,
					);
				}
			},
		});
	}

	return (
		<View className="flex-1 bg-background">
			<ScrollView
				{...scrollProps}
				className="flex-1 bg-background"
				contentContainerClassName="gap-4 p-6"
				contentInsetAdjustmentBehavior="automatic"
				keyboardShouldPersistTaps="handled"
			>
				<Text variant="h2">{t("auth.registration.heading")}</Text>
				{isOnline && serverError && (
					<ServerErrorNotice message={t("auth.registration.serverError")} />
				)}
				<View {...fieldProps("username")}>
					<TextField
						ref={inputRef("username")}
						label={t("auth.username.label")}
						description={USERNAME_HINT}
						placeholder={t("auth.username.placeholder")}
						value={values.username}
						onChangeText={(value) => update("username", value)}
						error={usernameError}
						autoCapitalize="none"
						autoCorrect={false}
						autoComplete="username-new"
						textContentType="username"
					/>
				</View>
				<View {...fieldProps("password")}>
					<PasswordField
						ref={inputRef("password")}
						label={t("auth.password.label")}
						description={PASSWORD_HINT}
						placeholder="********"
						value={values.password}
						onChangeText={(value) => update("password", value)}
						error={fieldErrors.password?.[0]}
						autoComplete="new-password"
						textContentType="newPassword"
						returnKeyType="go"
						onSubmitEditing={handleSubmit}
					/>
				</View>
				{rateLimited && (
					<Text className="text-destructive" accessibilityRole="alert">
						{t("auth.registration.rateLimited")}
					</Text>
				)}
				<Button disabled={!isOnline || registration.isPending} onPress={handleSubmit}>
					<Text>{t("auth.registration.submit")}</Text>
				</Button>
				<AuthSwitchLink
					text={t("auth.registration.toLogin")}
					linkText={t("auth.registration.toLoginLink")}
					to="/login"
				/>
			</ScrollView>
			<OfflineBanner header="native" />
		</View>
	);
}
