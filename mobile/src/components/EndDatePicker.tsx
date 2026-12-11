import { formatDay, formatIsoDate } from "@food-swap/shared/endDate";
import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { Keyboard, Pressable } from "react-native";

import { FormField } from "@/components/FormField";
import { Text } from "@/components/ui/text";
import { getEndDateRange } from "@/lib/endDateRange";
import { cn } from "@/lib/utils";

type Props = {
	label: string;
	/** "YYYY-MM-DD", or "" while no day was picked (the default day is shown, but not stored). */
	value: string;
	onChange: (value: string) => void;
	error?: string;
};

/** Android: a box that opens the system date dialog. iOS has its own picker. */
export function EndDatePicker({ label, value, onChange, error }: Props) {
	const { shownDay, shownDate, minimumDate, maximumDate } = getEndDateRange(value);

	function handlePress() {
		Keyboard.dismiss();

		DateTimePickerAndroid.open({
			value: shownDate,
			mode: "date",
			minimumDate,
			maximumDate,
			onValueChange: (_event, selected) => onChange(formatIsoDate(selected)),
		});
	}

	return (
		<FormField label={label} error={error}>
			<Pressable
				accessibilityRole="button"
				accessibilityLabel={label}
				accessibilityValue={{ text: formatDay(shownDay) }}
				onPress={handlePress}
				className={cn(
					"h-10 w-full justify-center rounded-md border border-input bg-background px-3 shadow-sm shadow-black/5 dark:bg-input/30",
					error && "border-destructive",
				)}
			>
				<Text className="text-base">{formatDay(shownDay)}</Text>
			</Pressable>
		</FormField>
	);
}
