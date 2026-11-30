import { DatePicker, Host } from "@expo/ui/swift-ui";
import { accessibilityLabel, datePickerStyle } from "@expo/ui/swift-ui/modifiers";
import { formatIsoDate } from "@food-swap/shared/endDate";

import { FormField } from "@/components/FormField";
import { useEndDateRange } from "@/hooks/useEndDateRange";

type Props = {
	label: string;
	/** "YYYY-MM-DD", or "" while no day was picked (the default day is shown, but not stored). */
	value: string;
	onChange: (value: string) => void;
	error?: string;
};

/** iOS: the native date picker; it opens its calendar when tapped. */
export function EndDatePicker({ label, value, onChange, error }: Props) {
	const { shownDate, minimumDate, maximumDate } = useEndDateRange(value);

	return (
		<FormField label={label} error={error}>
			<Host matchContents>
				<DatePicker
					selection={shownDate}
					range={{ start: minimumDate, end: maximumDate }}
					displayedComponents={["date"]}
					onDateChange={(date) => onChange(formatIsoDate(date))}
					modifiers={[datePickerStyle("compact"), accessibilityLabel(label)]}
				/>
			</Host>
		</FormField>
	);
}
