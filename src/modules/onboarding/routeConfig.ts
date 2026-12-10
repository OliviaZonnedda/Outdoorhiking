import type { RouteLevel } from "./onboardingStore";

export const ONBOARDING_ROUTES: Record<
	RouteLevel,
	{ title: string; text: string; trackName: string }
> = {
	mini: {
		title: "Mini wandeling",
		text: "Een korte, rustige wandeling om het park te leren kennen.",
		trackName: "Mini wandeling", // ← exact name in your tracks table
	},
	gemiddeld: {
		title: "Gemiddelde wandeling",
		text: "Een mooie middenweg: niet te kort, niet te lang.",
		trackName: "Gemiddelde wandeling", // ←
	},
	lang: {
		title: "Lange wandeling",
		text: "Een uitgebreide wandeling voor wie graag alles wil ontdekken.",
		trackName: "Lange wandeling", // ←
	},
};
