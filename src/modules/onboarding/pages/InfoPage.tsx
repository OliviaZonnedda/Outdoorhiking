import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import LineInfo from "../../dashboard/components/icons/onboardingIcons/infopage_line.svg";
import { PrimaryButton } from "../components/OnboardingUI";
import StepScreen from "../components/StepScreen";

export default function InfoPage() {
	return (
		<StepScreen
			step={1}
			line={LineInfo}
			lineTop={0.284}
			lineWidth={402 / 393}
			lineAspect={579 / 402}
		>
			<Text style={styles.title}>{"Welkom bij\nOutdoor\nHiking!"}</Text>
			<Text style={styles.text}>
				Ontdek park Den Brandt op een andere manier, met geluid als jouw gids.
				Voor we vertrekken, stellen we je enkele korte vragen. Zo kunnen we je
				helpen een wandeling te kiezen die bij jou past.
			</Text>

			<View style={styles.spacer} />
			<PrimaryButton
				label="Ontdek Outdoor Hiking"
				onPress={() => router.push("/onboarding/walker")}
			/>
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
	text: {
		marginTop: 52,
		maxWidth: 295,
		fontFamily: "Poppins_400Regular",
		fontSize: 15,
		lineHeight: 22,
		color: "#000",
	},
	spacer: { flex: 1 },
});
