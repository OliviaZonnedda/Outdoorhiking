import { router } from "expo-router";
import QuestionPage from "../components/QuestionPage";
import { setTime, useOnboarding, type TimeAnswer } from "../onboardingStore";
import StepScreen from "../components/StepScreen";
const OPTIONS: { value: TimeAnswer; label: string }[] = [
	{ value: "best_veel", label: "Best veel" },
	{ value: "gemiddeld", label: "Gemiddeld" },
	{ value: "niet_veel", label: "Niet al te veel" },
];

export default function TimePage() {
	const { time } = useOnboarding();

	return (
		<StepScreen step={3}>
			<QuestionPage
				title="Kies je wandeling"
				options={OPTIONS}
				selected={time}
				onSelect={(value) => {
					setTime(value);
					router.push("/onboarding/result");
				}}
			/>
		</StepScreen>
	);
}
