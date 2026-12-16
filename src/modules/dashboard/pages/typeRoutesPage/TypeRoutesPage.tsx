import OptionPinIcon from "@/modules/onboarding/components/OptionPinIcon";
import { YELLOW } from "@/modules/onboarding/components/OnboardingUI";
import { router } from "expo-router";
import {
	Pressable,
	StyleSheet,
	Text,
	useWindowDimensions,
	View,
} from "react-native";
import {
	SafeAreaView,
	useSafeAreaInsets,
} from "react-native-safe-area-context";
import LineTypeRoutes from "../../components/icons/lineIcons/tweedepagina_lijn.svg";

/** De lijn-SVG heeft een viewBox van 402 x 579 en is ontworpen op 393 breed. */
const LINE_RATIO = 579 / 402;
const LINE_WIDTH_SCALE = 402 / 393;
const LINE_TOP = 0.277;
/** Ruimte onder de knoppen voor de zwevende navbar. */
const NAVBAR_CLEARANCE = 88;

type ChoiceProps = {
	label: string;
	onPress: () => void;
};

function ChoiceButton({ label, onPress }: ChoiceProps) {
	return (
		<Pressable
			style={({ pressed }) => [
				styles.choice,
				pressed ? styles.choiceHighlighted : styles.choicePlain,
			]}
			onPress={onPress}
			accessibilityRole="button"
			accessibilityLabel={label}
		>
			{({ pressed }) => (
				<>
					<View style={styles.pin}>
						<OptionPinIcon active={pressed} height={36} />
					</View>
					<Text style={styles.choiceText}>{label}</Text>
				</>
			)}
		</Pressable>
	);
}

export default function TypeRoutesPage() {
	const { width, height } = useWindowDimensions();
	const insets = useSafeAreaInsets();
	const lineWidth = width * LINE_WIDTH_SCALE;
	const lineHeight = lineWidth * LINE_RATIO;

	return (
		<View style={styles.container}>
			<View
				style={[styles.lineWrap, { top: height * LINE_TOP }]}
				pointerEvents="none"
			>
				<LineTypeRoutes width={lineWidth} height={lineHeight} />
			</View>

			<SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
				<View
					style={[styles.content, { paddingBottom: insets.bottom + NAVBAR_CLEARANCE }]}
				>
					<Text style={styles.title}>
						{"Hoe wil je op\nontdekking\ngaan?"}
					</Text>
					<Text style={styles.subtitle}>
						Volg een uitgestippelde wandeling of trek je eigen pad. Bepaal hoe
						je de omgeving beleeft.
					</Text>

					<View style={styles.spacer} />

					<View style={styles.choices}>
						<ChoiceButton
							label="Kies een wandeling"
							onPress={() => router.push("/routes")}
						/>
						<ChoiceButton
							label="Geen wandeling nodig"
							onPress={() => router.push("/map")}
						/>
					</View>
				</View>
			</SafeAreaView>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: "#fff",
	},
	safe: { flex: 1 },
	lineWrap: { position: "absolute", left: 0, right: 0 },
	content: {
		flex: 1,
		paddingHorizontal: 24,
		paddingTop: 62,
	},
	title: {
		fontFamily: "Poppins_400Regular",
		fontSize: 46,
		lineHeight: 60,
		color: "#000",
	},
	subtitle: {
		marginTop: 26,
		fontFamily: "Poppins_400Regular",
		fontSize: 15,
		lineHeight: 22,
		color: "#000",
	},
	spacer: { flex: 1 },
	choices: { gap: 20 },
	choice: {
		height: 64,
		borderRadius: 32,
		borderWidth: 1,
		flexDirection: "row",
		alignItems: "center",
		paddingLeft: 24,
		gap: 18,
	},
	choiceHighlighted: {
		backgroundColor: YELLOW,
		borderColor: YELLOW,
	},
	choicePlain: {
		backgroundColor: "#fff",
		borderColor: "#000",
	},
	pin: { width: 22, alignItems: "center" },
	choiceText: {
		fontFamily: "Poppins_600SemiBold",
		fontSize: 16,
		color: "#000",
	},
});
