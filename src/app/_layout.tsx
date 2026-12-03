import { useCallback, useState } from "react";
import { View, StyleSheet } from "react-native";
import { Stack } from "expo-router";
import {
	useFonts,
	Poppins_400Regular,
	Poppins_600SemiBold,
	Poppins_700Bold_Italic,
} from "@expo-google-fonts/poppins";
import Navbar from "@/modules/dashboard/components/Navbar";
import OpeningAnimation from "@/modules/dashboard/animations/OpeningAnimation";
import LoadingAnimation from "@/modules/dashboard/animations/LoadingAnimation";
import { useActiveSoundwork } from "@/modules/soundWorks/activeSoundwork";

export default function RootLayout() {
	const [fontsLoaded] = useFonts({
		Poppins_400Regular,
		Poppins_600SemiBold,
		Poppins_700Bold_Italic,
	});
	const [step, setStep] = useState<"opening" | "loading" | "done">("opening");
	// While a soundwork's card is open it covers the bottom of the screen, so
	// the floating navbar steps aside (the card lives in the map screen).
	const activeSoundwork = useActiveSoundwork();

	const showLoading = useCallback(() => setStep("loading"), []);
	const showApp = useCallback(() => setStep("done"), []);

	if (!fontsLoaded) return null;

	return (
		<View style={{ flex: 1 }}>
			<Stack screenOptions={{ headerShown: false }} />
			{!activeSoundwork && <Navbar />}

			{step !== "done" && (
				<View style={styles.overlay}>
					{step === "opening" ? (
						<OpeningAnimation onFinish={showLoading} />
					) : (
						<LoadingAnimation onFinish={showApp} />
					)}
				</View>
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	overlay: {
		position: "absolute",
		top: 0,
		right: 0,
		bottom: 0,
		left: 0,
		zIndex: 10,
	},
});
