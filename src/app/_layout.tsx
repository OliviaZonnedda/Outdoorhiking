import {
	Poppins_400Regular,
	Poppins_600SemiBold,
	Poppins_700Bold_Italic,
	useFonts,
} from "@expo-google-fonts/poppins";
import LoadingAnimation from "@/modules/dashboard/animations/LoadingAnimation";
import OpeningAnimation from "@/modules/dashboard/animations/OpeningAnimation";
import Navbar from "@/modules/dashboard/components/Navbar";
import { Stack, usePathname } from "expo-router"; // NEW: usePathname
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";

export default function RootLayout() {
	const [fontsLoaded] = useFonts({
		Poppins_400Regular,
		Poppins_600SemiBold,
		Poppins_700Bold_Italic,
	});
	const [step, setStep] = useState<"opening" | "loading" | "done">("opening");

	// NEW: no navbar anywhere in the onboarding
	const pathname = usePathname();
	const hideNavbar =
		pathname === "/" ||
		pathname.startsWith("/onboarding") ||
		pathname === "/profileDetail" ||
		pathname === "/tracking";

	const showLoading = useCallback(() => setStep("loading"), []);
	const showApp = useCallback(() => setStep("done"), []);

	if (!fontsLoaded) return null;

	return (
		<View style={{ flex: 1 }}>
			<Stack screenOptions={{ headerShown: false }} />
			{!hideNavbar && <Navbar />}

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
