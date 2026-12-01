import {
	getDefaultEndDay,
	getMaxEndDay,
	getMinEndDay,
	parseEndDate,
	toLocalDate,
} from "@food-swap/shared/endDate";

/**
 * The day an end date picker shows and the limits to pick from, like on the web. Without a valid
 * value the default day is shown. The limits are Berlin days, the pickers work with local dates.
 */
export function getEndDateRange(value: string) {
	const shownDay = parseEndDate(value).status === "valid" ? value : getDefaultEndDay();

	return {
		shownDay,
		shownDate: toLocalDate(shownDay),
		minimumDate: toLocalDate(getMinEndDay()),
		maximumDate: toLocalDate(getMaxEndDay()),
	};
}
