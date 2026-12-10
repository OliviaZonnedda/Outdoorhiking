import { setActiveTrack } from "@/modules/tracks/activeTrack";
import { Redirect, router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { supabase } from "../../../../supabase";
import {
	PrimaryButton,
	Screen,
	TextLink,
	YELLOW,
} from "../components/OnboardingUI";
import {
	completeOnboarding,
	routeLevel,
	useOnboarding,
} from "../onboardingStore";
import { ONBOARDING_ROUTES } from "../routeConfig";

type ActiveTrack = NonNullable<Parameters<typeof setActiveTrack>[0]>;

export default function ResultPage() {
	const { walker, time } = useOnboarding();
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");

	if (!walker || !time) return <Redirect href="/onboarding/walker" />;

	const route = ONBOARDING_ROUTES[routeLevel(walker, time)];

	const startWalk = async () => {
		setBusy(true);
		setError("");

		const { data, error: lookupError } = await supabase
			.from("tracks")
			.select("*")
			.ilike("name", route.trackName)
			.limit(1);

		if (lookupError || !data || data.length === 0) {
			setError(
				lookupError?.message ?? `Route "${route.trackName}" niet gevonden.`,
			);
			setBusy(false);
			return;
		}

		completeOnboarding();
		setActiveTrack(data[0] as ActiveTrack);
		router.replace("/onboarding/walk");
	};

	const goHome = () => {
		completeOnboarding();
		router.replace("/");
	};

	return (
		<Screen>
			<Text style={styles.title}>We stellen je deze route voor!</Text>

			<View style={styles.middle}>
				<View style={styles.card}>
					<Text style={styles.cardTitle}>{route.title}</Text>
					<Text style={styles.cardText}>{route.text}</Text>
				</View>
			</View>

			{error !== "" && <Text style={styles.error}>{error}</Text>}

			<PrimaryButton
				label="Start met wandelen"
				onPress={startWalk}
				loading={busy}
			/>
			<TextLink
				label="Ik kies liever zelf, ga naar homepage"
				onPress={goHome}
			/>
		</Screen>
	);
}

const styles = StyleSheet.create({
	title: {
		fontFamily: "Poppins_700Bold_Italic",
		fontSize: 28,
		lineHeight: 40,
		color: "#000",
	},
	middle: { flex: 1, justifyContent: "center" },
	card: {
		backgroundColor: YELLOW,
		borderRadius: 36,
		paddingVertical: 36,
		paddingHorizontal: 24,
		alignItems: "center",
	},
	cardTitle: {
		fontFamily: "Poppins_600SemiBold",
		fontSize: 26,
		textAlign: "center",
		color: "#000",
	},
	cardText: {
		marginTop: 12,
		fontFamily: "Poppins_400Regular",
		fontSize: 16,
		lineHeight: 25,
		textAlign: "center",
		color: "#000",
	},
	error: {
		fontFamily: "Poppins_400Regular",
		fontSize: 13,
		color: "#b00020",
		textAlign: "center",
		marginBottom: 12,
	},
});
