import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

export default function WalkPage() {
	return (
		<View style={styles.container}>
			<Text style={styles.text}>
				Open the app on a phone or emulator to see the map.
			</Text>
			<Pressable
				onPress={() => router.replace("/")}
				accessibilityRole="button"
				style={styles.button}
			>
				<Text style={styles.buttonText}>Naar home</Text>
			</Pressable>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		justifyContent: "center",
		alignItems: "center",
		paddingHorizontal: 24,
		backgroundColor: "#fff",
	},
	text: { fontSize: 16, textAlign: "center", color: "#000" },
	button: {
		marginTop: 20,
		height: 48,
		paddingHorizontal: 24,
		borderRadius: 24,
		backgroundColor: "#000",
		justifyContent: "center",
	},
	buttonText: { fontSize: 15, fontWeight: "600", color: "#fff" },
});
