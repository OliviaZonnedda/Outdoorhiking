import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import ChoiceOption from "../components/ChoiceOption";
import LineTime from "../../dashboard/components/icons/lineIcons/onboardingderdepagina_lijn.svg";
import { PrimaryButton } from "../components/OnboardingUI";
import StepScreen from "../components/StepScreen";
import { setTime, type TimeAnswer, useOnboarding } from "../onboardingStore";

/**
 * De wandeling die je kiest, wordt opgeslagen als het oude tijdsantwoord:
 * kort = niet_veel, middel = gemiddeld, lang = best_veel.
 */
const WALKS: {
	value: TimeAnswer;
	title: string;
	minutes: string;
	distance: string;
	text: string;
}[] = [
	{
		value: "niet_veel",
		title: "De David",
		minutes: "± 10 min.",
		distance: "900 m",
		text: "Volg de weg waar het standbeeld van David rust.",
	},
	{
		value: "gemiddeld",
		title: "Klanken in het groen",
		minutes: "± 15 min.",
		distance: "1.2 km",
		text: "Een wandeling waarbij je meer tijd neemt in het landschap.",
	},
	{
		value: "best_veel",
		title: "Gulden Spoorweg",
		minutes: "± 25 min.",
		distance: "3 km",
		text: "Volg de weg naar het gouden pad",
	},
];

export default function TimePage() {
	const { time } = useOnboarding();

	const next = () => {
		if (!time) return;
		router.push("/onboarding/result");
	};

	return (
		<StepScreen
			step={3}
			line={LineTime}
			lineTop={0.363}
			lineWidth={402 / 393}
			lineAspect={425 / 402}
			onBack={() => router.back()}
		>
			<Text style={styles.title}>{"Kies je\nwandeling"}</Text>

			<View style={styles.options}>
				{WALKS.map((walk) => (
					<ChoiceOption
						key={walk.value}
						pill
						title={walk.title}
						text={walk.text}
						meta={{ minutes: walk.minutes, distance: walk.distance }}
						selected={time === walk.value}
						onPress={() => setTime(walk.value)}
					/>
				))}
			</View>

			<View style={styles.spacer} />
			<PrimaryButton label="Volgende" onPress={next} disabled={!time} />
		</StepScreen>
	);
}

const styles = StyleSheet.create({
	title: {
		fontFamily: "Poppins_400Regular",
		fontSize: 42,
		lineHeight: 50,
		color: "#000",
	},
	options: { marginTop: 52, gap: 12 },
	spacer: { flex: 1 },
});
