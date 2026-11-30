import type { ReactNode, Ref } from "react";
import { type TextInputInstance, type TextInputProps, View } from "react-native";

import { FormField } from "@/components/FormField";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Props = TextInputProps & {
	label: string;
	description?: string;
	error?: string;
	/** Shown inside the field on the right, e.g. a button that shows the password. */
	accessory?: ReactNode;
	/** Shown directly below the field, before the description and error, e.g. search results. */
	children?: ReactNode;
	/** The input itself, e.g. to focus it. */
	ref?: Ref<TextInputInstance>;
};

/** A text input in a `FormField`, with an optional accessory inside and content below it. */
export function TextField({
	label,
	description,
	error,
	accessory,
	multiline,
	children,
	...props
}: Props) {
	const Field = multiline ? Textarea : Input;

	return (
		<FormField label={label} description={description} error={error}>
			<View className="justify-center">
				<Field
					accessibilityLabel={label}
					// The screen reader reads the description with the field
					accessibilityHint={description}
					invalid={Boolean(error)}
					className={accessory ? "pr-11" : undefined}
					{...props}
				/>
				{accessory ? <View className="absolute right-0">{accessory}</View> : null}
			</View>
			{children}
		</FormField>
	);
}
