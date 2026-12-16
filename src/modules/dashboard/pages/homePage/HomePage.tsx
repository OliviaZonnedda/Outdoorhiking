import WelcomeScreen from "@/modules/onboarding/components/WelcomeScreen";
import { resetOnboarding } from "@/modules/onboarding/onboardingStore";
import { router } from "expo-router";
import { Alert } from "react-native";

export default function HomePage() {
	const askReset = () => {
		Alert.alert(
			"Onboarding opnieuw doen?",
			"Je begint weer bij het welkomscherm voor nieuwe gebruikers.",
			[
				{ text: "Annuleren", style: "cancel" },
				{
					text: "Ja",
					onPress: () => {
						resetOnboarding();
						router.replace("/onboarding");
					},
				},
			],
		);
	};

	return (
		<WelcomeScreen
			onStart={() => router.push("/typeRoutes")}
			onSecretLongPress={__DEV__ ? askReset : undefined}
		/>
	);
}
