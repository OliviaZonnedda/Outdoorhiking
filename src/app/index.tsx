import HomePage from "@/modules/dashboard/pages/homePage/HomePage";
import { useOnboarding } from "@/modules/onboarding/onboardingStore";
import { Redirect } from "expo-router";

export default function Index() {
	const { loaded, done } = useOnboarding();

	if (!loaded) return null;
	if (!done) return <Redirect href="/onboarding" />;

	return <HomePage />;
}
