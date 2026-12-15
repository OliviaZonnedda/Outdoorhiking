import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import ChoiceOption from "../components/ChoiceOption";
import { PrimaryButton } from "../components/OnboardingUI";
import StepScreen from "../components/StepScreen";
import {
	completeOnboarding,
	setStyle,
	type StyleAnswer,
	useOnboarding,
} from "../onboardingStore";

const OPTIONS: { value: StyleAnswer; title: string; text: string }[] = [
	{
		value: "poezie",
		title: "Poëzie",
		text: "Woorden die je aan het denken zetten.",
	},
	{
		value: "muziek",
		title: "Muziek",
		text: "Ontdek klanken, ritmes en melodieën.",
	},
	{
		value: "verhalen",
		title: "Verhalen",
		text: "Laat je meenemen door stemmen en vertellingen.",
	},
];

export default function WalkerPage() {
	const { style: saved } = useOnboarding();
	const [selected, setSelected] = useState<StyleAnswer | null>(saved);

	const next = () => {
		if (!selected) return;
		setStyle(selected);
		router.push("/onboarding/time");
	};

	const skip = () => {
		completeOnboarding();
		router.replace("/typeRoutes");
	};

	return (
		<StepScreen step={2} onSkip={skip}>
			<Text style={styles.title}>Welke stijl spreekt jou het meest aan?</Text>
			<Text style={styles.subtitle}>
				Iedereen beleeft geluid op zijn eigen manier. Wat ontdek jij het liefst?
			</Text>

			<View style={styles.options}>
				{OPTIONS.map((option) => (
					<ChoiceOption
						key={option.value}
						title={option.title}
						text={option.text}
						selected={selected === option.value}
						onPress={() => setSelected(option.value)}
					/>
				))}
			</View>

			<View style={styles.spacer} />
			<PrimaryButton label="Volgende" onPress={next} disabled={!selected} />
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
	subtitle: {
		marginTop: 20,
		fontFamily: "Poppins_400Regular",
		fontSize: 16,
		lineHeight: 24,
		color: "#000",
	},
	options: { marginTop: 32, gap: 16 },
	spacer: { flex: 1 },
});
