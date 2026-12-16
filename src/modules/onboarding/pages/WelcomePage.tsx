import { router } from "expo-router";
import WelcomeScreen from "../components/WelcomeScreen";
import { completeOnboarding } from "../onboardingStore";

export default function WelcomePage() {
	return <WelcomeScreen onStart={() => router.push("/onboarding/info")} />;
}
