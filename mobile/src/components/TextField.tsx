import type { ReactNode, Ref } from "react";
import { type TextInputInstance, type TextInputProps, View } from "react-native";

import { FormField } from "@/components/FormField";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type Props = TextInputProps & {
	label: string;
	description?: string;
	error?: string;
	/** Shown inside the field on the left, e.g. a location pin. */
	icon?: ReactNode;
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
	icon,
	accessory,
	multiline,
	children,
	className,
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
					{...props}
					// A className from outside adds to the padding for the icon and accessory
					className={cn(icon && "pl-9", accessory && "pr-11", className)}
				/>
				{/* Lies over the field's left edge; taps on it go through to the input */}
				{icon ? (
					<View pointerEvents="none" className="absolute left-3">
						{icon}
					</View>
				) : null}
				{accessory ? <View className="absolute right-0">{accessory}</View> : null}
			</View>
			{children}
		</FormField>
	);
}
