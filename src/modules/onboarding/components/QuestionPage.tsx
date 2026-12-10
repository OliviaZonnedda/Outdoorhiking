import { StyleSheet, Text, View } from "react-native";
import { OptionButton, Screen, StepLabel } from "./OnboardingUI";

type Option<T extends string> = { value: T; label: string };

type Props<T extends string> = {
	step: string;
	title: string;
	options: Option<T>[];
	selected: T | null;
	onSelect: (value: T) => void;
};

export default function QuestionPage<T extends string>({
	step,
	title,
	options,
	selected,
	onSelect,
}: Props<T>) {
	return (
		<Screen>
			<StepLabel text={step} />
			<Text style={styles.title}>{title}</Text>

			<View style={styles.options}>
				{options.map((option) => (
					<OptionButton
						key={option.value}
						label={option.label}
						selected={selected === option.value}
						onPress={() => onSelect(option.value)}
					/>
				))}
			</View>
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
	options: { marginTop: 40, gap: 16 },
});
