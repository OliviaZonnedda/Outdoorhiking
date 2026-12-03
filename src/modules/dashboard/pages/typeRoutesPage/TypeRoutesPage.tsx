import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

type ChoiceProps = {
	label: string;
	onPress: () => void;
};

/** Black pill with a lime arrow circle, as in the "Voor we starten" design. */
function ChoiceButton({ label, onPress }: ChoiceProps) {
	return (
		<Pressable
			style={({ pressed }) => [styles.choice, pressed && styles.pressed]}
			onPress={onPress}
			accessibilityRole="button"
			accessibilityLabel={label}
		>
			<Text style={styles.choiceText}>{label}</Text>
			<View style={styles.arrow}>
				<Svg width={22} height={22} viewBox="0 0 24 24">
					<Path
						d="M9 5 L16 12 L9 19"
						stroke="#000"
						strokeWidth={2.6}
						fill="none"
						strokeLinecap="round"
						strokeLinejoin="round"
					/>
				</Svg>
			</View>
		</Pressable>
	);
}

export default function TypeRoutesPage() {
	return (
		<SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
			<View style={styles.content}>
				<Text style={styles.title}>Voor we starten</Text>

				<Text style={styles.question}>Wenst u een voorgestelde route ?</Text>
				<ChoiceButton
					label="Kies mijn route"
					onPress={() => router.push("/routes")}
				/>

				<Text style={[styles.question, styles.secondQuestion]}>
					Geen route nodig ?
				</Text>
				<ChoiceButton
					label="Start zonder hulp"
					onPress={() => router.push("/map")}
				/>
			</View>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: "#fff",
	},
	content: {
		paddingHorizontal: 32,
		paddingTop: 52,
	},
	pressed: {
		opacity: 0.8,
	},
	title: {
		fontFamily: "Poppins_700Bold_Italic",
		fontSize: 40,
		lineHeight: 50,
		color: "#000",
		marginBottom: 28,
	},
	question: {
		fontFamily: "Poppins_400Regular",
		fontSize: 21,
		lineHeight: 30,
		color: "#000",
		maxWidth: 300,
		marginBottom: 26,
	},
	secondQuestion: {
		marginTop: 40,
	},
	choice: {
		height: 68,
		borderRadius: 34,
		backgroundColor: "#000",
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		paddingLeft: 30,
		paddingRight: 8,
	},
	choiceText: {
		fontFamily: "Poppins_600SemiBold",
		fontSize: 18,
		color: "#fff",
	},
	arrow: {
		width: 52,
		height: 52,
		borderRadius: 26,
		backgroundColor: "#E8FB6A",
		alignItems: "center",
		justifyContent: "center",
	},
});
