import type { resources } from "@food-swap/shared/i18n";

/** The slide IDs with texts under `about.slides.<id>` in the shared texts. */
type SlideId = Exclude<keyof typeof resources.de.translation.about.slides, "position" | "source">;

export type SlideContent = {
	id: SlideId;
	type: "team" | "news" | "facts" | "waste";
	source?: string;
	image?: string;
};

export const SLIDES: SlideContent[] = [
	{
		id: "why-tomatoes",
		type: "team",
	},
	{
		id: "yearly-food-waste",
		type: "facts",
		source: "Umweltbundesamt",
	},
	{
		id: "mobile-app-release",
		type: "news",
	},
	{
		id: "the-strich",
		type: "team",
	},
	{
		id: "tomato-etymology",
		type: "facts",
		source: "DWDS",
	},
	{
		id: "tomato-variety",
		type: "facts",
		source: "Verbraucherzentrale",
	},
	{
		id: "u-for-unicorn",
		type: "team",
	},
];
