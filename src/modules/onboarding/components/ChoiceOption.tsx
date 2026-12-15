import { Pressable, StyleSheet, Text, View } from "react-native";
import { YELLOW } from "./OnboardingUI";
import OptionPinIcon from "./OptionPinIcon";

type Props = {
	title: string;
	text: string;
	selected: boolean;
	onPress: () => void;
};

export default function ChoiceOption({
	title,
	text,
	selected,
	onPress,
}: Props) {
	return (
		<Pressable
			onPress={onPress}
			accessibilityRole="radio"
			accessibilityState={{ selected }}
			accessibilityLabel={`${title}. ${text}`}
			style={({ pressed }) => [
				styles.card,
				selected && styles.cardSelected,
				pressed && styles.pressed,
			]}
		>
			<OptionPinIcon active={selected} />
			<View style={styles.texts}>
				<Text style={styles.title}>{title}</Text>
				<Text style={styles.text}>{text}</Text>
			</View>
		</Pressable>
	);
}

const styles = StyleSheet.create({
	card: {
		flexDirection: "row",
		alignItems: "center",
		gap: 22,
		minHeight: 76,
		paddingHorizontal: 22,
		paddingVertical: 14,
		borderRadius: 14,
		borderWidth: 1,
		borderColor: "#000",
		backgroundColor: "#fff",
	},
	cardSelected: { backgroundColor: YELLOW, borderColor: "#E3D35A" },
	pressed: { opacity: 0.8 },
	texts: { flex: 1 },
	title: { fontFamily: "Poppins_400Regular", fontSize: 18, color: "#000" },
	text: {
		marginTop: 2,
		fontFamily: "Poppins_400Regular",
		fontSize: 11,
		color: "#000",
	},
});
