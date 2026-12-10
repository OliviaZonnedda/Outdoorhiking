import LogoIcon from "@/modules/dashboard/components/icons/navbarIcons/logoIcon";
import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import {
	PrimaryButton,
	Screen,
	TextLink,
	YELLOW,
} from "../components/OnboardingUI";

export default function WelcomePage() {
	return (
		<Screen background={YELLOW}>
			<View style={styles.center}>
				<LogoIcon size={120} />
				<Text style={styles.title}>Welkom bij{"\n"}Outdoorhiking</Text>
				<Text style={styles.text}>
					Ontdek het park te voet en luister onderweg naar de kunstwerken.
				</Text>
			</View>

			<PrimaryButton
				label="Aan de slag"
				onPress={() =>
					router.push({
						pathname: "/onboarding/name",
						params: { flow: "full" },
					})
				}
			/>
			<TextLink
				label="Tutorial overslaan"
				onPress={() =>
					router.push({
						pathname: "/onboarding/name",
						params: { flow: "skip" },
					})
				}
			/>
		</Screen>
	);
}

const styles = StyleSheet.create({
	center: { flex: 1, alignItems: "center", justifyContent: "center" },
	title: {
		marginTop: 24,
		fontFamily: "Poppins_700Bold_Italic",
		fontSize: 32,
		lineHeight: 44,
		textAlign: "center",
		color: "#000",
	},
	text: {
		marginTop: 16,
		paddingHorizontal: 12,
		fontFamily: "Poppins_400Regular",
		fontSize: 16,
		lineHeight: 26,
		textAlign: "center",
		color: "#000",
	},
});
