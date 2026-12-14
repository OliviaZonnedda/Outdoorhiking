import { router } from "expo-router";
import {
	Pressable,
	StyleSheet,
	Text,
	useWindowDimensions,
	View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Text as SvgText } from "react-native-svg";
import LineWelcome from "../../dashboard/components/icons/onboardingIcons/line_welcomepage.svg";
import { YELLOW } from "../components/OnboardingUI";

const FRAME_W = 393;
const FRAME_H = 852;

const OUTLINE_FONT = "Poppins_400Regular";
const OUTLINE_STROKE = 0.7;
const OUTLINE_LINES = [
	{ text: "Out", x: 4, y: 181, size: 195 },
	{ text: "doo", x: 4, y: 310, size: 182 },
	{ text: "r", x: 6, y: 440, size: 195 },
	{ text: "Hik", x: 8, y: 570, size: 190 },
	{ text: "ing", x: 8, y: 700, size: 190 },
];

export default function WelcomePage() {
	const { width } = useWindowDimensions();
	const insets = useSafeAreaInsets();
	const s = width / FRAME_W;
	const artHeight = FRAME_H * s;

	const go = (flow: "full" | "skip") =>
		router.push({ pathname: "/onboarding/name", params: { flow } });

	return (
		<View style={styles.screen}>
			{/* Het omlijnde woord */}
			<View style={[styles.art, { height: artHeight }]} pointerEvents="none">
				<Svg
					width={width}
					height={artHeight}
					viewBox={`0 0 ${FRAME_W} ${FRAME_H}`}
				>
					{OUTLINE_LINES.map((line) => (
						<SvgText
							key={line.text + line.y}
							x={line.x}
							y={line.y}
							fontFamily={OUTLINE_FONT}
							fontSize={line.size}
							fill="none"
							stroke="#000"
							strokeWidth={OUTLINE_STROKE}
						>
							{line.text}
						</SvgText>
					))}
				</Svg>
			</View>

			<View style={[styles.art, { height: artHeight }]} pointerEvents="none">
				<LineWelcome
					width={width}
					height={artHeight}
					preserveAspectRatio="xMidYMin slice"
				/>
			</View>

			<Text
				style={[
					styles.withSound,
					{
						top: 340 * s,
						right: 20 * s,
						fontSize: 48 * s,
						lineHeight: 52 * s,
					},
				]}
			>
				With Sound
			</Text>

			<View
				style={[
					styles.bottom,
					{
						bottom: Math.max(85 * s, insets.bottom + 40),
						paddingHorizontal: 20 * s,
					},
				]}
			>
				<Text
					style={[
						styles.slogan,
						{
							fontSize: 48 * s,
							lineHeight: 46 * s,
							marginLeft: 10 * s,
							marginBottom: -10 * s,
						},
					]}
				>
					{"& Other\nFireworks"}
				</Text>

				<Pressable
					onPress={() => go("full")}
					accessibilityRole="button"
					accessibilityLabel="Start"
					style={({ pressed }) => [styles.button, pressed && styles.pressed]}
				>
					<Text style={styles.buttonText}>Start</Text>
				</Pressable>

				<Pressable
					onPress={() => go("skip")}
					hitSlop={10}
					accessibilityRole="button"
					accessibilityLabel="Sla tutorial over"
					style={({ pressed }) => [styles.linkWrap, pressed && styles.pressed]}
				>
					<Text style={styles.link}>Sla tutorial over</Text>
				</Pressable>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	screen: { flex: 1, backgroundColor: YELLOW },
	art: {
		position: "absolute",
		top: 0,
		left: 0,
		right: 0,
		overflow: "hidden",
	},
	withSound: {
		position: "absolute",
		fontFamily: "Poppins_600SemiBold",
		textAlign: "right",
		color: "#000",
	},
	bottom: { position: "absolute", left: 0, right: 0 },
	slogan: { fontFamily: "Poppins_600SemiBold", color: "#000" },
	button: {
		height: 48,
		borderRadius: 24,
		borderWidth: 1,
		borderColor: "#000",
		backgroundColor: "#fff",
		alignItems: "center",
		justifyContent: "center",
	},
	buttonText: {
		fontFamily: "Poppins_600SemiBold",
		fontSize: 16,
		color: "#000",
	},
	linkWrap: { alignSelf: "center", paddingTop: 14, paddingBottom: 4 },
	link: {
		fontFamily: "Poppins_600SemiBold",
		fontSize: 12,
		color: "#000",
	},
	pressed: { opacity: 0.75 },
});
