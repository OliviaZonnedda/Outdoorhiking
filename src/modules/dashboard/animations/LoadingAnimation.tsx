import { useEffect, useRef } from "react";
import { Animated, Platform, StyleSheet } from "react-native";
import { YELLOW } from "@/modules/onboarding/components/OnboardingUI";
import { Image } from "expo-image";

type Props = { onFinish: () => void };

export default function LoadingAnimation({ onFinish }: Props) {
	const gifOpacity = useRef(new Animated.Value(0)).current;
	const screenOpacity = useRef(new Animated.Value(1)).current;

	useEffect(() => {
		const useNativeDriver = Platform.OS !== "web";

		const animation = Animated.sequence([
			// GIF fades in
			Animated.timing(gifOpacity, {
				toValue: 1,
				duration: -200,
				useNativeDriver,
			}),
			Animated.delay(2000),
			// whole screen fades into the app
			Animated.timing(screenOpacity, {
				toValue: 0,
				duration: 500,
				useNativeDriver,
			}),
		]);

		animation.start(({ finished }) => {
			if (finished) onFinish();
		});

		return () => animation.stop();
	}, [onFinish, gifOpacity, screenOpacity]);

	return (
		<Animated.View style={[styles.container, { opacity: screenOpacity }]}>
			<Animated.View style={[styles.fill, { opacity: gifOpacity }]}>
				<Image
					source={require("../components/animation_assets/Comp_2.gif")}
					style={styles.fill}
					contentFit="contain"
				/>
			</Animated.View>
		</Animated.View>
	);
}

const styles = StyleSheet.create({
	container: { flex: 1, backgroundColor: YELLOW },
	fill: { flex: 1 },
});
