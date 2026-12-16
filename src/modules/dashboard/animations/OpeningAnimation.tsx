import { useEffect, useRef } from "react";
import {
	View,
	Text,
	Animated,
	Easing,
	Platform,
	StyleSheet,
} from "react-native";
import { YELLOW } from "@/modules/onboarding/components/OnboardingUI";
import LogoIcon from "../components/icons/navbarIcons/logoIcon";

type Props = { onFinish: () => void };

export default function OpeningAnimation({ onFinish }: Props) {
	const scale = useRef(new Animated.Value(0)).current;
	const opacity = useRef(new Animated.Value(0)).current;

	useEffect(() => {
		const useNativeDriver = Platform.OS !== "web";

		const animation = Animated.sequence([
			// fade and scale in
			Animated.parallel([
				Animated.timing(scale, {
					toValue: 1,
					duration: 500,
					easing: Easing.out(Easing.back(1.7)),
					useNativeDriver,
				}),
				Animated.timing(opacity, {
					toValue: 1,
					duration: 500,
					useNativeDriver,
				}),
			]),
			Animated.delay(2000),
			// fade and scale out
			Animated.parallel([
				Animated.timing(scale, {
					toValue: 0,
					duration: 400,
					easing: Easing.back(1.7),
					useNativeDriver,
				}),
				Animated.timing(opacity, {
					toValue: 0,
					duration: 400,
					useNativeDriver,
				}),
			]),
		]);

		animation.start(({ finished }) => {
			if (finished) onFinish();
		});

		return () => animation.stop();
	}, [onFinish, scale, opacity]);

	return (
		<View style={styles.container}>
			<Animated.View
				style={[styles.content, { opacity, transform: [{ scale }] }]}
			>
				<LogoIcon size={150} />
				<Text style={styles.title}>Outdoorhiking</Text>
			</Animated.View>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		justifyContent: "center",
		alignItems: "center",
		backgroundColor: YELLOW,
	},
	content: { alignItems: "center" },
	title: {
		marginTop: 14,
		fontSize: 20,
		fontWeight: "bold",
		fontStyle: "italic",
		color: "#000",
	},
});
