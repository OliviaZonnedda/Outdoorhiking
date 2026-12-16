import { Pressable, StyleSheet, Text, View } from "react-native";
import ClockSvg from "../../dashboard/components/icons/klok_icon.svg";
import LocationSvg from "../../dashboard/components/icons/distance_pin.svg";
import { YELLOW } from "./OnboardingUI";
import OptionPinIcon from "./OptionPinIcon";

type Props = {
	title: string;
	text: string;
	selected: boolean;
	onPress: () => void;
	/** Minuten en afstand, zoals bij de wandelingen. */
	meta?: { minutes: string; distance: string };
	/** Volledig afgeronde "pil"-vorm, zoals bij de wandelingen. */
	pill?: boolean;
};

export default function ChoiceOption({
	title,
	text,
	selected,
	onPress,
	meta,
	pill = false,
}: Props) {
	return (
		<Pressable
			onPress={onPress}
			accessibilityRole="radio"
			accessibilityState={{ selected }}
			accessibilityLabel={`${title}. ${text}`}
			style={({ pressed }) => [
				styles.card,
				pill ? styles.pill : styles.rounded,
				selected && styles.selected,
				pressed && styles.pressed,
			]}
		>
			<View style={styles.pin}>
				<OptionPinIcon active={selected} />
			</View>

			<View style={styles.texts}>
				<Text style={[styles.title, meta && styles.titleBold]}>{title}</Text>

				{meta && (
					<View style={styles.meta}>
						<View style={styles.metaItem}>
							<ClockSvg width={11} height={11} />
							<Text style={styles.metaText}>{meta.minutes}</Text>
						</View>
						<View style={styles.metaItem}>
							<LocationSvg width={11} height={11} />
							<Text style={styles.metaText}>{meta.distance}</Text>
						</View>
					</View>
				)}

				<Text style={styles.text}>{text}</Text>
			</View>
		</Pressable>
	);
}

const styles = StyleSheet.create({
	card: {
		flexDirection: "row",
		alignItems: "center",
		gap: 20,
		paddingLeft: 20,
		paddingRight: 20,
		paddingVertical: 14,
		borderWidth: 1,
		borderColor: "#000",
		backgroundColor: "#fff",
	},
	rounded: { minHeight: 64, borderRadius: 16 },
	pill: { minHeight: 84, borderRadius: 42 },
	selected: { backgroundColor: YELLOW, borderColor: YELLOW },
	pressed: { opacity: 0.8 },
	pin: { width: 22, alignItems: "center" },
	texts: { flex: 1 },
	title: { fontFamily: "Poppins_400Regular", fontSize: 18, color: "#000" },
	titleBold: { fontFamily: "Poppins_600SemiBold", fontSize: 16 },
	meta: { flexDirection: "row", alignItems: "center", gap: 14, marginTop: 2 },
	metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
	metaText: { fontFamily: "Poppins_400Regular", fontSize: 9, color: "#000" },
	text: {
		marginTop: 3,
		fontFamily: "Poppins_400Regular",
		fontSize: 10,
		lineHeight: 14,
		color: "#000",
	},
});
