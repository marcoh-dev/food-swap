/**
 * Listings mock users saved to their "Favoriten". `at` is `+N HH:mm`: saved N days after the
 * listing was created, like the chat messages.
 */
export type MockSavedListing = {
	user: string;
	listing: string;
	at: string;
};

/** One listing saved by several users, for the number next to the heart. */
function savedBy(listing: string, at: string, users: string[]): MockSavedListing[] {
	return users.map((user) => ({ user, listing, at }));
}

export const mockSavedListings: MockSavedListing[] = [
	// Jana: running, reserved and expired listings, plus a deactivated one (shown greyed out)
	{ user: "jana", listing: "mehmet-12", at: "+2 09:40" },
	{ user: "jana", listing: "lotte-06", at: "+1 21:05" },
	{ user: "jana", listing: "mehmet-16", at: "+0 20:30" },
	{ user: "jana", listing: "fabian-20", at: "+1 07:15" },
	{ user: "jana", listing: "gerda-01", at: "+1 12:00" },
	{ user: "jana", listing: "ines-03", at: "+0 19:45" },
	{ user: "jana", listing: "mehmet-07", at: "+1 18:20" },
	{ user: "jana", listing: "lotte-15", at: "+3 10:10" },
	{ user: "jana", listing: "ole-06", at: "+2 16:50" },
	{ user: "jana", listing: "fabian-01", at: "+1 08:30" },
	{ user: "jana", listing: "ole-03", at: "+0 22:00" },

	// Jana's own listings: popular, reserved, deactivated and expired ones; the others have 0
	...savedBy("jana-06", "+2 18:10", [
		"ole",
		"mehmet",
		"lotte",
		"fabian",
		"ines",
		"gerda",
		"heinz",
		"kim",
		"sepp",
	]),
	...savedBy("jana-01", "+1 20:15", ["mehmet", "lotte", "gerda", "kim", "ines"]),
	...savedBy("jana-02", "+3 08:45", ["heinz"]),
	...savedBy("jana-20", "+1 19:30", ["ole", "kim", "heinz"]),
	...savedBy("jana-13", "+5 12:20", ["gerda", "sepp", "ole", "fabian"]),
	...savedBy("jana-07", "+2 09:05", ["mehmet", "ines"]),
	...savedBy("jana-15", "+4 21:40", ["lotte"]),

	// Other listings near the top of the offers list; with Jana, "Pflaumenmus" has 9
	...savedBy("lotte-06", "+2 17:25", [
		"ole",
		"mehmet",
		"fabian",
		"ines",
		"gerda",
		"heinz",
		"kim",
		"sepp",
	]),
	...savedBy("mehmet-16", "+1 10:10", ["ole", "gerda"]),
	...savedBy("gerda-08", "+1 13:35", ["mehmet", "sepp"]),
	...savedBy("kim-05", "+1 18:50", ["lotte"]),
	...savedBy("lotte-22", "+1 21:15", ["ines", "kim"]),
	...savedBy("sepp-10", "+2 07:55", ["heinz"]),
	...savedBy("ines-15", "+1 16:05", ["fabian", "gerda", "ole", "lotte"]),
	...savedBy("heinz-04", "+3 11:30", ["sepp", "kim", "mehmet", "ines", "gerda", "ole"]),
	...savedBy("fabian-03", "+2 14:45", ["ines", "lotte"]),
	...savedBy("ole-02", "+1 09:20", ["heinz", "sepp"]),
];
