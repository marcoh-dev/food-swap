/**
 * Listings mock users saved to their "Favoriten". `at` is `+N HH:mm`: saved N days after the
 * listing was created, like the chat messages.
 */
export type MockSavedListing = {
	user: string;
	listing: string;
	at: string;
};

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
];
