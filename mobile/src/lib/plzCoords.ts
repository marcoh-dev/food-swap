import plzCoordsJson from "@/assets/data/plz-coords.json";

/** The centre of a German postal code area, or undefined if unknown. */
const plzCoords = plzCoordsJson as unknown as Record<
	string,
	[lat: number, lng: number] | undefined
>;

export function coordsForPostalCode(postalCode: string | null) {
	return postalCode ? plzCoords[postalCode] : undefined;
}
