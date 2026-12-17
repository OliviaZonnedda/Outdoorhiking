import { YELLOW } from "@/modules/onboarding/components/OnboardingUI";
import { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import PinActiveSvg from "../onboardingIcons/pin_button_active.svg";
import PinSvg from "../onboardingIcons/pin_button_nonactive.svg";

/** De exacte verhoudingen van de twee pin-SVG's. */
const ACTIVE_RATIO = 948 / 499;
const INACTIVE_RATIO = 956 / 499;

type Props = {
	number: string | number;
	active?: boolean;
	/** Breedte in px van de pin. */
	size?: number;
};

export default function PinIcon({
	number,
	active = false,
	size = 22,
}: Props) {
	const Pin = active ? PinActiveSvg : PinSvg;
	const height = size * (active ? ACTIVE_RATIO : INACTIVE_RATIO);

	// Pulserende ring rond het hoofd van de speld, om ze op de kaart op te vallen.
	const [pulse] = useState(() => new Animated.Value(0));

	useEffect(() => {
		pulse.setValue(0);
		const loop = Animated.loop(
			Animated.timing(pulse, {
				toValue: 1,
				duration: active ? 1200 : 1800,
				easing: Easing.out(Easing.ease),
				useNativeDriver: true,
			}),
		);
		loop.start();
		return () => loop.stop();
	}, [active, pulse]);

	const ringScale = pulse.interpolate({
		inputRange: [0, 1],
		outputRange: [1, active ? 2.4 : 2],
	});
	const ringOpacity = pulse.interpolate({
		inputRange: [0, 0.15, 1],
		outputRange: [0, active ? 0.5 : 0.35, 0],
	});

	return (
		<View style={{ width: size, height }}>
			<Animated.View
				pointerEvents="none"
				style={[
					styles.pulseRing,
					{
						width: size,
						height: size,
						borderRadius: size / 2,
						backgroundColor: active ? YELLOW : "#000000",
						opacity: ringOpacity,
						transform: [{ scale: ringScale }],
					},
				]}
			/>
			<Pin width={size} height={height} />

			{/* Het nummer staat in het ronde hoofd van de pin. */}
			<View style={[styles.head, { width: size, height: size }]}>
				<Text
					style={[
						styles.number,
						{
							fontSize: size * 0.42,
							color: active ? YELLOW : "#000000",
						},
					]}
				>
					{number}
				</Text>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	pulseRing: {
		position: "absolute",
		top: 0,
		left: 0,
	},
	head: {
		position: "absolute",
		top: 0,
		left: 0,
		alignItems: "center",
		justifyContent: "center",
	},
	number: { fontFamily: "Poppins_600SemiBold" },
});
