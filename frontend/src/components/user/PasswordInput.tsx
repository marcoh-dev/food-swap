"use client";

import { EyeIcon, EyeOffIcon } from "lucide-react";
import { useT } from "next-i18next/client";
import { useState } from "react";

import {
	InputGroup,
	InputGroupAddon,
	InputGroupButton,
	InputGroupInput,
} from "@/components/ui/input-group";

type Props = React.ComponentProps<typeof InputGroupInput> & {
	id: string;
	name: string;
};

/** A password field with a button that shows or hides the password. */
export default function PasswordInput({ id, name, autoComplete = "off", ...props }: Props) {
	const { t } = useT();
	const [isVisible, setIsVisible] = useState(false);

	function handleToggleVisibility() {
		setIsVisible((previous) => !previous);
	}

	return (
		<InputGroup>
			<InputGroupInput
				id={id}
				name={name}
				autoComplete={autoComplete}
				autoCapitalize="off"
				autoCorrect="off"
				{...props}
				type={isVisible ? "text" : "password"}
			/>
			<InputGroupAddon align="inline-end">
				<InputGroupButton
					type="button"
					size="icon-xs"
					onClick={handleToggleVisibility}
					aria-label={isVisible ? t("auth.password.hide") : t("auth.password.show")}
					aria-pressed={isVisible}
				>
					{isVisible ? <EyeOffIcon /> : <EyeIcon />}
				</InputGroupButton>
			</InputGroupAddon>
		</InputGroup>
	);
}
