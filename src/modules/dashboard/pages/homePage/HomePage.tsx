import { resetOnboarding } from "@/modules/onboarding/onboardingStore";
import { Ionicons } from "@react-native-vector-icons/ionicons";
import { Image } from "expo-image";
import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function HomePage() {
	return (
		<SafeAreaView style={styles.screen} edges={["top"]}>
			<ScrollView
				contentContainerStyle={styles.content}
				showsVerticalScrollIndicator={false}
			>
				<Text style={styles.title}>Welkom op{"\n"}Outdoorhiking</Text>

				<Pressable
					style={({ pressed }) => [styles.button, pressed && styles.pressed]}
					onPress={() => router.push("/typeRoutes")}
					accessibilityRole="button"
					accessibilityLabel="Start je avontuur"
				>
					<Text style={styles.buttonText}>Start je avontuur</Text>
					<View style={styles.buttonCircle}>
						<Ionicons name="chevron-forward" size={20} color="#000" />
					</View>
				</Pressable>

				<View style={styles.card}>
					<Text style={styles.cardTitle}>Park Den Brandt</Text>

					<Pressable
						onPress={() => router.push("/map")}
						accessibilityRole="button"
						accessibilityLabel="Open de kaart van Park Den Brandt"
						style={({ pressed }) => pressed && styles.pressed}
					></Pressable>

					<Text style={styles.heading}>Openingsuren park</Text>
					<Text style={styles.hours}>24/7</Text>

					<Text style={[styles.heading, styles.headingSpacing]}>
						Openingsuren Follie bar
					</Text>
					<Text style={styles.text}>Zaterdag: 10u tot zonsondergang</Text>
					<Text style={styles.text}>Zondag: 10u tot zonsondergang</Text>
				</View>

				{/* Only while developing: start the onboarding again. */}
				{__DEV__ && (
					<Pressable
						onPress={() => {
							resetOnboarding();
							router.replace("/onboarding");
						}}
						hitSlop={8}
						style={styles.devLink}
					>
						<Text style={styles.devText}>Onboarding opnieuw doen (test)</Text>
					</Pressable>
				)}
			</ScrollView>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	screen: { flex: 1, backgroundColor: "#fff" },
	content: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 140 },
	pressed: { opacity: 0.75 },
	title: {
		fontFamily: "Poppins_700Bold_Italic",
		fontSize: 32,
		lineHeight: 44,
		color: "#000",
	},
	button: {
		marginTop: 24,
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
	card: {
		marginTop: 28,
		backgroundColor: "#FFF36D",
		borderRadius: 36,
		padding: 16,
		alignItems: "center",
	},
	cardTitle: {
		fontFamily: "Poppins_600SemiBold",
		fontSize: 22,
		color: "#000",
		marginTop: 4,
		marginBottom: 14,
	},
	mapImage: { width: "100%", aspectRatio: 1.15, borderRadius: 28 },
	heading: {
		fontFamily: "Poppins_600SemiBold",
		fontSize: 18,
		color: "#000",
		marginTop: 24,
		textAlign: "center",
	},
	headingSpacing: { marginTop: 28 },
	hours: {
		fontFamily: "Poppins_400Regular",
		fontSize: 20,
		color: "#000",
		marginTop: 8,
	},
	text: {
		fontFamily: "Poppins_400Regular",
		fontSize: 15,
		color: "#000",
		textAlign: "center",
		marginTop: 6,
	},
	devLink: { alignSelf: "center", marginTop: 24, paddingVertical: 8 },
	devText: {
		fontFamily: "Poppins_400Regular",
		fontSize: 12,
		color: "#888",
		textDecorationLine: "underline",
	},
});
