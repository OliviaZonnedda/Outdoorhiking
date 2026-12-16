import { router } from "expo-router";
import {
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	View,
} from "react-native";
import {
	SafeAreaView,
	useSafeAreaInsets,
} from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

const PURPOSES = [
	"De app verbeteren",
	"Om je locatie te kunnen bepalen op de kaart",
	"Inhoud op jou afstemmen",
	"Suggesties die aansluiten bij je interesses.",
];

function BackArrow() {
	return (
		<Svg width={16} height={16} viewBox="0 0 16 16" fill="none">
			<Path
				d="M14 8H2M7 3L2 8l5 5"
				stroke="#000"
				strokeWidth={1.5}
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
		</Svg>
	);
}

export default function TrackingPage() {
	const insets = useSafeAreaInsets();

	const allowTracking = () => {
		// TODO (collega): sla "tracking toegestaan" op (bijv. in AsyncStorage)
		// en ga daarna verder in de app.
	};

	const continueWithoutTracking = () => {
		// TODO (collega): sla "geen tracking" op (bijv. in AsyncStorage)
		// en ga daarna verder in de app.
	};

	return (
		<SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
			<ScrollView
				contentContainerStyle={[
					styles.content,
					{ paddingBottom: insets.bottom + 32 },
				]}
				showsVerticalScrollIndicator={false}
			>
				<Pressable
					hitSlop={10}
					accessibilityRole="button"
					accessibilityLabel="Terug"
					style={({ pressed }) => [styles.back, pressed && styles.pressed]}
					onPress={() => router.back()}
				>
					<BackArrow />
					<Text style={styles.backText}>Terug</Text>
				</Pressable>

				<Text style={styles.title}>Tracking en privacy</Text>

				<Text style={styles.subheading}>Wat houdt tracking in?</Text>
				<Text style={styles.body}>
					Tracking helpt ons te begrijpen hoe je de app gebruikt en welke
					inhoud bij je past. Dat doen we alleen als jij de toestemming
					geeft.
				</Text>

				<Text style={styles.label}>WAARVOOR GEBRUIKEN WE DIT?</Text>

				<View style={styles.purposes}>
					{PURPOSES.map((purpose) => (
						<Text key={purpose} style={styles.purpose}>
							{purpose}
						</Text>
					))}
				</View>

				<View style={styles.infoBox}>
					<Text style={styles.infoTitle}>Jij houdt de controle</Text>
					<Text style={styles.infoText}>
						Tracking staat standaard uit. Je kunt je keuze altijd wijzigen via
						Instellingen.
					</Text>
				</View>

				<Pressable
					accessibilityRole="button"
					accessibilityLabel="Tracking toestaan"
					style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
					onPress={allowTracking}
				>
					<Text style={styles.primaryText}>Tracking toestaan</Text>
				</Pressable>

				<Pressable
					accessibilityRole="button"
					accessibilityLabel="Doorgaan zonder tracking"
					style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}
					onPress={continueWithoutTracking}
				>
					<Text style={styles.secondaryText}>Doorgaan zonder tracking</Text>
				</Pressable>
			</ScrollView>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	safe: { flex: 1, backgroundColor: "#fff" },
	content: {
		paddingHorizontal: 24,
		paddingTop: 18,
	},
	pressed: { opacity: 0.75 },
	back: {
		flexDirection: "row",
		alignItems: "center",
		gap: 7,
		alignSelf: "flex-start",
	},
	backText: {
		fontFamily: "Poppins_400Regular",
		fontSize: 13,
		color: "#000",
	},
	title: {
		marginTop: 18,
		fontFamily: "Poppins_400Regular",
		fontSize: 30,
		lineHeight: 40,
		color: "#000",
	},
	subheading: {
		marginTop: 22,
		fontFamily: "Poppins_600SemiBold",
		fontSize: 13,
		lineHeight: 19,
		color: "#000",
	},
	body: {
		marginTop: 6,
		fontFamily: "Poppins_400Regular",
		fontSize: 11,
		lineHeight: 17,
		color: "#000",
	},
	label: {
		marginTop: 20,
		fontFamily: "Poppins_600SemiBold",
		fontSize: 9,
		letterSpacing: 0.5,
		color: "#000",
	},
	purposes: {
		marginTop: 10,
		gap: 8,
	},
	purpose: {
		fontFamily: "Poppins_400Regular",
		fontSize: 11,
		lineHeight: 17,
		color: "#000",
	},
	infoBox: {
		marginTop: 22,
		backgroundColor: "#FFF1F3",
		borderRadius: 14,
		paddingHorizontal: 16,
		paddingVertical: 14,
	},
	infoTitle: {
		fontFamily: "Poppins_600SemiBold",
		fontSize: 12,
		lineHeight: 18,
		color: "#000",
	},
	infoText: {
		marginTop: 4,
		fontFamily: "Poppins_400Regular",
		fontSize: 10,
		lineHeight: 15,
		color: "#444",
	},
	primary: {
		marginTop: 20,
		height: 50,
		borderRadius: 25,
		backgroundColor: "#000",
		alignItems: "center",
		justifyContent: "center",
	},
	primaryText: {
		fontFamily: "Poppins_600SemiBold",
		fontSize: 13,
		color: "#fff",
	},
	secondary: {
		marginTop: 12,
		height: 50,
		borderRadius: 25,
		borderWidth: 1,
		borderColor: "#000",
		backgroundColor: "#fff",
		alignItems: "center",
		justifyContent: "center",
	},
	secondaryText: {
		fontFamily: "Poppins_600SemiBold",
		fontSize: 13,
		color: "#000",
	},
});
