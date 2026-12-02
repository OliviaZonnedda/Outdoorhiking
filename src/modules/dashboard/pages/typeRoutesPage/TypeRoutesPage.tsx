import { View, Text, Pressable, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons } from "@react-native-vector-icons/ionicons";

type ButtonProps = { label: string; onPress: () => void };

function ArrowButton({ label, onPress }: ButtonProps) {
	return (
		<Pressable
			style={styles.button}
			onPress={onPress}
			accessibilityRole="button"
			accessibilityLabel={label}
		>
			<Text style={styles.buttonText}>{label}</Text>
			<View style={styles.buttonCircle}>
				<Ionicons name="chevron-forward" size={20} color="#000" />
			</View>
		</Pressable>
	);
}

export default function TypeRoutesPage() {
	return (
		<SafeAreaView style={styles.screen} edges={["top"]}>
			<View style={styles.content}>
				<Text style={styles.title}>Voor we starten</Text>

				<Text style={styles.question}>Wenst u een voorgestelde route ?</Text>
				<ArrowButton
					label="Kies mijn route"
					onPress={() => router.push("/routes")}
				/>

				<Text style={[styles.question, styles.questionSpacing]}>
					Geen route nodig ?
				</Text>
				<ArrowButton
					label="Start zonder hulp"
					onPress={() => router.push("/map")}
				/>
			</View>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	screen: { flex: 1, backgroundColor: "#fff" },
	content: { paddingHorizontal: 24, paddingTop: 32 },
	title: {
		fontFamily: "Poppins_700Bold_Italic",
		fontSize: 32,
		lineHeight: 44,
		color: "#000",
	},
	question: {
		fontFamily: "Poppins_400Regular",
		fontSize: 20,
		lineHeight: 32,
		color: "#000",
		marginTop: 24,
	},
	questionSpacing: { marginTop: 40 },
	button: {
		marginTop: 28,
		height: 56,
		borderRadius: 28,
		backgroundColor: "#000",
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		paddingLeft: 30,
		paddingRight: 6,
	},
	buttonText: {
		fontFamily: "Poppins_600SemiBold",
		fontSize: 16,
		color: "#fff",
	},
	buttonCircle: {
		width: 44,
		height: 44,
		borderRadius: 22,
		backgroundColor: "#FFF36D",
		alignItems: "center",
		justifyContent: "center",
	},
});
