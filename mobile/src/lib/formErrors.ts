/** The first field in `labels` (screen order) that has an error, with its label and error text. */
export function findFirstError<T extends string>(
	labels: Record<T, string>,
	getError: (name: T) => string | undefined,
) {
	for (const name of Object.keys(labels) as T[]) {
		const error = getError(name);
		if (error) {
			return { name, label: labels[name], error };
		}
	}

	return null;
}
