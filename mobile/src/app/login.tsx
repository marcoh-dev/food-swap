import { LOGIN_FAILED_MESSAGE, LOGIN_RATE_LIMITED_MESSAGE } from "@food-swap/shared/messages";
import { loginSchema, type LoginValues } from "@food-swap/shared/schemas/user";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { AccessibilityInfo, ScrollView, View } from "react-native";
import { z } from "zod";

import { isRateLimitedError, isUnauthorizedError } from "@/api/request";
import { AuthSwitchLink } from "@/components/AuthSwitchLink";
import { OfflineBanner } from "@/components/OfflineBanner";
import { PasswordField } from "@/components/PasswordField";
import { ServerErrorNotice } from "@/components/ServerErrorNotice";
import { TextField } from "@/components/TextField";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { useFirstErrorFocus } from "@/hooks/useFirstErrorFocus";
import { useIsOnline } from "@/hooks/useIsOnline";
import { useLogin } from "@/hooks/useLogin";
import { isLoginRedirect } from "@/lib/routes";

type FieldErrors = Partial<Record<keyof LoginValues, string[]>>;

const LABELS = { username: "Benutzername", password: "Passwort" };

export default function Login() {
	const router = useRouter();
	const { redirect } = useLocalSearchParams();
	const login = useLogin();
	const isOnline = useIsOnline();
	const [values, setValues] = useState<LoginValues>({ username: "", password: "" });
	const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
	const { scrollProps, fieldProps, inputRef, focusFirstError } = useFirstErrorFocus(LABELS);

	// Errors the user can do something about; anything else shows the server error notice
	const loginErrorMessage = isUnauthorizedError(login.error)
		? LOGIN_FAILED_MESSAGE
		: isRateLimitedError(login.error)
			? LOGIN_RATE_LIMITED_MESSAGE
			: null;

	useEffect(() => {
		if (loginErrorMessage) {
			AccessibilityInfo.announceForAccessibility(loginErrorMessage);
		}
	}, [loginErrorMessage]);

	function update(field: keyof LoginValues, value: string) {
		setValues((previous) => ({ ...previous, [field]: value }));
		setFieldErrors((previous) => ({ ...previous, [field]: undefined }));
		if (login.isError) {
			login.reset();
		}
	}

	function handleSubmit() {
		if (!isOnline) {
			return;
		}

		const result = loginSchema.safeParse(values);
		if (!result.success) {
			const errors = z.flattenError(result.error).fieldErrors;
			setFieldErrors(errors);
			focusFirstError((name) => errors[name]?.[0]);
			return;
		}

		login.mutate(result.data, {
			onSuccess: () => {
				router.back();
				if (isLoginRedirect(redirect)) {
					router.navigate(redirect);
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
				<Text variant="h2">Schön, dass du da bist!</Text>
				{isOnline && login.isError && !loginErrorMessage && (
					<ServerErrorNotice message="Die Anmeldung hat nicht geklappt. Bitte versuche es später erneut." />
				)}
				<View {...fieldProps("username")}>
					<TextField
						ref={inputRef("username")}
						label={LABELS.username}
						placeholder="Pomodoro"
						value={values.username}
						onChangeText={(value) => update("username", value)}
						error={fieldErrors.username?.[0]}
						autoCapitalize="none"
						autoCorrect={false}
						autoComplete="username"
						textContentType="username"
					/>
				</View>
				<View {...fieldProps("password")}>
					<PasswordField
						ref={inputRef("password")}
						label={LABELS.password}
						placeholder="********"
						value={values.password}
						onChangeText={(value) => update("password", value)}
						error={fieldErrors.password?.[0]}
						autoComplete="current-password"
						textContentType="password"
						returnKeyType="go"
						onSubmitEditing={handleSubmit}
					/>
				</View>
				{loginErrorMessage && (
					<Text className="text-destructive" accessibilityRole="alert">
						{loginErrorMessage}
					</Text>
				)}
				<Button disabled={!isOnline || login.isPending} onPress={handleSubmit}>
					<Text>Anmelden</Text>
				</Button>
				<AuthSwitchLink
					text="Neu bei FoodSwap? Hier geht's zur"
					linkText="Registrierung"
					to="/registration"
				/>
			</ScrollView>
			<OfflineBanner header="native" />
		</View>
	);
}
