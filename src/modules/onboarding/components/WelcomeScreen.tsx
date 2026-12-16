import {
	Pressable,
	StyleSheet,
	Text,
	useWindowDimensions,
	View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import LineWelcome from "../../dashboard/components/icons/onboardingIcons/line_welcomepage.svg";
import { YELLOW } from "./OnboardingUI";

/** Het ontwerp is 393 breed; alle maten schalen mee met de breedte van het scherm. */
const FRAME_W = 393;

type Props = {
	onStart: () => void;
	/** Toont een klein "Sla tutorial over" onder de knop. Laat weg om het te verbergen. */

	/** Verborgen gebaar: lang indrukken op de kleine tekst. Alleen voor testen. */
	onSecretLongPress?: () => void;
};

export default function WelcomeScreen({
	onStart,

	onSecretLongPress,
}: Props) {
	const { width } = useWindowDimensions();
	const insets = useSafeAreaInsets();
	const s = width / FRAME_W;
	// De lijn staat op het ontwerp iets rechts van het midden.
	const lineWidth = width * 0.94;
	const lineHeight = lineWidth * (819 / 352);
	// "Outdoor" is het breedste woord van de titel. Verklein de titel als het
	// niet binnen het scherm past, anders vallen de letters rechts weg.
	const titleSize = Math.min(96 * s, (width - 60 * s) / 4.05);
	// Poppins heeft lange staarten (g, j, p). Te weinig regelhoogte snijdt ze af.
	const titleLineHeight = titleSize * 1.24;

	return (
		<View style={styles.screen}>
			{/* De doorlopende lijn, achter de tekst */}
			<View
				style={[styles.lineWrap, { left: width * 0.105 }]}
				pointerEvents="none"
			>
				<LineWelcome width={lineWidth} height={lineHeight} />
			</View>

			<View
				style={{
					paddingTop: insets.top + 12 * s,
					paddingHorizontal: 30 * s,
				}}
			>
				<Text
					allowFontScaling={false}
					style={[
						styles.title,
						{
							fontSize: titleSize,
							lineHeight: titleLineHeight,
							letterSpacing: -2 * s,
							paddingBottom: 4 * s,
						},
					]}
				>
					{"Out\ndoor\nHiking"}
				</Text>

				<Text
					style={[
						styles.tagline,
						{ marginTop: 14 * s, fontSize: 24 * s, lineHeight: 28 * s },
					]}
				>
					With Sound
				</Text>
				<Text style={[styles.sub, { fontSize: 20 * s, lineHeight: 22 * s }]}>
					{"& Other\nFireworks"}
				</Text>

				{/* Tekst met steun; lang indrukken = onboarding resetten (alleen dev). */}
				<Pressable
					accessible={false}
					disabled={!onSecretLongPress}
					delayLongPress={1500}
					onLongPress={onSecretLongPress}
					style={{ marginTop: 24 * s, marginLeft: 175 * s, maxWidth: 150 * s }}
				>
					<Text
						style={[styles.credit, { fontSize: 10 * s, lineHeight: 14 * s }]}
					>
						Met steun van de Vlaamse Gemeenschap & Stad Antwerpen
					</Text>
				</Pressable>
			</View>

			<View
				style={[
					styles.bottom,
					{ left: 30 * s, right: 30 * s, bottom: insets.bottom + 28 * s },
				]}
			>
				<Pressable
					onPress={onStart}
					accessibilityRole="button"
					accessibilityLabel="Start"
					style={({ pressed }) => [styles.button, pressed && styles.pressed]}
				>
					<Text style={styles.buttonText}>Start</Text>
				</Pressable>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	screen: { flex: 1, backgroundColor: YELLOW },
	lineWrap: { position: "absolute", top: 0 },
	title: { fontFamily: "Poppins_400Regular", color: "#000" },
	tagline: { fontFamily: "Poppins_400Regular", color: "#000" },
	sub: { fontFamily: "Poppins_400Regular", color: "#000" },
	credit: { fontFamily: "Poppins_400Regular", color: "#000" },
	bottom: { position: "absolute" },
	button: {
		height: 40,
		borderRadius: 20,
		borderWidth: 1,
		borderColor: "#000",
		backgroundColor: "#fff",
		alignItems: "center",
		justifyContent: "center",
	},
	buttonText: {
		fontFamily: "Poppins_600SemiBold",
		fontSize: 14,
		color: "#000",
	},
	linkWrap: { alignSelf: "center", paddingTop: 14 },
	link: { fontFamily: "Poppins_600SemiBold", fontSize: 12, color: "#000" },
	pressed: { opacity: 0.75 },
});
