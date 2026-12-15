import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { PrimaryButton } from "../components/OnboardingUI";
import StepScreen from "../components/StepScreen";

export default function InfoPage() {
	return (
		<StepScreen step={1}>
			<Text style={styles.title}>
				Welkom bij{"\n"}Outdoor{"\n"}Hiking!
			</Text>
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
		fontSize: 40,
		lineHeight: 52,
		color: "#000",
	},
	text: {
		marginTop: 24,
		maxWidth: 300,
		fontFamily: "Poppins_400Regular",
		fontSize: 15,
		lineHeight: 22,
		color: "#000",
	},
	spacer: { flex: 1 },
});
