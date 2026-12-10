import { router } from "expo-router";
import QuestionPage from "../components/QuestionPage";
import {
	setWalker,
	useOnboarding,
	type WalkerAnswer,
} from "../onboardingStore";

const OPTIONS: { value: WalkerAnswer; label: string }[] = [
	{ value: "echt_wel", label: "Echt wel" },
	{ value: "een_beetje", label: "Een beetje" },
	{ value: "geen_fan", label: "Echt geen fan" },
];

export default function WalkerPage() {
	const { walker } = useOnboarding();

	return (
		<QuestionPage
			step="Stap 2 van 3"
			title="Ben je een echte wandelaar?"
			options={OPTIONS}
			selected={walker}
			onSelect={(value) => {
				setWalker(value);
				router.push("/onboarding/time");
			}}
		/>
	);
}
