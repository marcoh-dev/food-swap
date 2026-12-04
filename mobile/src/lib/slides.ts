export type SlideContent = {
	id: string;
	type: "team" | "news" | "facts" | "waste";
	title: string;
	body: string;
	source?: string;
	image?: string;
};

export const SLIDES: SlideContent[] = [
	{
		id: "why-tomatoes",
		type: "team",
		title: "Warum Tomatoes?",
		body: "Die drei EntwicklerInnen hinter FoodSwap lieben Pomodori. Und finden es lustig, die Lerntechnik „Pomodoro“ auch mal als „Tomato“ zu bezeichnen.",
	},
	{
		id: "yearly-food-waste",
		type: "facts",
		title: "Wegwerfen\nist keine Lösung!",
		body: "In Deutschland wirft jede Person pro Jahr durchschnittlich 75 kg Lebensmittel weg. Das sind ungefähr 600 Tomaten. Lasst mal lieber tauschen und verschenken.",
		source: "Umweltbundesamt",
	},
	{
		id: "mobile-app-release",
		type: "news",
		title: "Neues aus dem Beet",
		body: "FoodSwap gibt's bald auch als Mobile App! Mehr dazu in Kürze.",
	},
	{
		id: "the-strich",
		type: "team",
		title: "Der Strich",
		body: "Aus dem Alltag: Drei EntwicklerInnen schauen gemeinsam auf ihren Code.\n„Da fehlt ein Strich.“\n„Was für ein Strich?“",
	},
	{
		id: "tomato-etymology",
		type: "facts",
		title: "Woher kommt das Wort Tomate?",
		body: "Das Wort stammt aus dem Nahuatl: Die Azteken nannten die Frucht „tomatl“. In Deutschland war sie lange nur als Zierpflanze „Liebesapfel“ bekannt.",
		source: "DWDS",
	},
	{
		id: "tomato-variety",
		type: "facts",
		title: "Schätzungsweise 10.000 Sorten",
		body: "Tomaten unterscheiden sich in Größe, Form, Farbe, Konsistenz und Geschmack. In den Handel kommen meist nur etwa 10 Sorten.",
		source: "Verbraucherzentrale",
	},
	{
		id: "u-for-unicorn",
		type: "team",
		title: "U wie Unicorn",
		body: "Dieser Versprecher hat mehr Beachtung verdient. Ein Vorschlag für das NATO-Buchstabieralphabet!\n„Foxtrot, Unicorn, Charlie, Kilo …“",
	},
];
