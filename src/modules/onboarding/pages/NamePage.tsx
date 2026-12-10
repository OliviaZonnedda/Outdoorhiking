import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { PrimaryButton, Screen, StepLabel } from "../components/OnboardingUI";
import { completeOnboarding, setName, useOnboarding } from "../onboardingStore";

export default function NamePage() {
	const { flow } = useLocalSearchParams<{ flow?: string }>();
	const skip = flow === "skip";
	const { name: savedName } = useOnboarding();
	const [value, setValue] = useState(savedName);
	const trimmed = value.trim();

	const next = () => {
		if (!trimmed) return;
		setName(trimmed);

		if (skip) {
			completeOnboarding();
			router.replace("/typeRoutes");
		} else {
			router.push("/onboarding/walker");
		}
	};

	return (
		<Screen>
			{!skip && <StepLabel text="Stap 1 van 3" />}
			<Text style={styles.title}>
				{skip ? "Hoe heet je?" : "Laten we kennismaken"}
			</Text>
			<Text style={styles.text}>
				{skip ? "Vul je naam in." : "Wat is je naam?"}
			</Text>

			<TextInput
				style={styles.input}
				value={value}
				onChangeText={setValue}
				placeholder="Je naam"
				placeholderTextColor="#888"
				autoFocus
				autoCapitalize="words"
				autoCorrect={false}
				maxLength={30}
				returnKeyType="next"
				onSubmitEditing={next}
			/>

			<View style={styles.spacer} />
			<PrimaryButton label="Volgende" onPress={next} disabled={!trimmed} />
		</Screen>
	);
}

const styles = StyleSheet.create({
	title: {
		fontFamily: "Poppins_700Bold_Italic",
		fontSize: 30,
		lineHeight: 42,
		color: "#000",
	},
	text: {
		marginTop: 8,
		fontFamily: "Poppins_400Regular",
		fontSize: 18,
		color: "#000",
	},
	input: {
		marginTop: 32,
		height: 60,
		borderRadius: 30,
		borderWidth: 1.5,
		borderColor: "#000",
		paddingHorizontal: 24,
		fontFamily: "Poppins_400Regular",
		fontSize: 18,
		color: "#000",
	},
	spacer: { flex: 1 },
});
