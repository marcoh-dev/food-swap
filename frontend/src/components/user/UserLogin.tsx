"use client";

import { loginSchema, type LoginValues } from "@food-swap/shared/schemas/user";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useT } from "next-i18next/client";
import { Controller, useForm } from "react-hook-form";

import { loginAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { applyServerErrors } from "@/utils/form";

import PasswordInput from "./PasswordInput";

export function UserLogin({ redirectTo }: { redirectTo?: string }) {
	const { t } = useT();
	const form = useForm<LoginValues>({
		resolver: zodResolver(loginSchema),
		defaultValues: { username: "", password: "" },
		mode: "onSubmit",
		reValidateMode: "onChange",
	});

	const registrationHref = redirectTo
		? `/registration?redirect=${encodeURIComponent(redirectTo)}`
		: "/registration";

	async function handleSubmit(values: LoginValues) {
		const result = await loginAction(values, redirectTo);
		applyServerErrors(form.setError, result);
	}

	return (
		<>
			<form className="mt-4" noValidate onSubmit={form.handleSubmit(handleSubmit)}>
				<FieldGroup>
					<Controller
						name="username"
						control={form.control}
						render={({ field, fieldState }) => (
							<Field data-invalid={fieldState.invalid}>
								<FieldLabel htmlFor="username">
									{t("auth.username.label")}
								</FieldLabel>
								<Input
									{...field}
									id="username"
									type="text"
									placeholder={t("auth.username.placeholder")}
									required
									autoComplete="username"
									autoCapitalize="off"
									autoCorrect="off"
									aria-invalid={fieldState.invalid}
									aria-describedby={
										fieldState.invalid ? "username-error" : undefined
									}
								/>
								<FieldError id="username-error" errors={[fieldState.error]} />
							</Field>
						)}
					/>
					<Controller
						name="password"
						control={form.control}
						render={({ field, fieldState }) => (
							<Field data-invalid={fieldState.invalid}>
								<FieldLabel htmlFor="password">
									{t("auth.password.label")}
								</FieldLabel>
								<PasswordInput
									{...field}
									id="password"
									autoComplete="current-password"
									placeholder="********"
									required
									aria-invalid={fieldState.invalid}
									aria-describedby={
										fieldState.invalid ? "password-error" : undefined
									}
								/>
								<FieldError id="password-error" errors={[fieldState.error]} />
							</Field>
						)}
					/>
				</FieldGroup>

				<FieldError className="mt-3" errors={[form.formState.errors.root]} />

				<Button type="submit" className="mt-3" disabled={form.formState.isSubmitting}>
					{t("auth.login.submit")}
				</Button>
			</form>
			<div className="text-[10px] font-light">
				{t("auth.login.toRegistration")}{" "}
				<Link href={registrationHref} className="underline">
					{t("auth.login.toRegistrationLink")}
				</Link>
				.
			</div>
		</>
	);
}
