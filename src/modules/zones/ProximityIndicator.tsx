import { Ionicons } from "@react-native-vector-icons/ionicons";
import { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";

/** Icon size at full volume; at the edge of the radius it is half of this. */
const MAX_SIZE = 56;
const MIN_SCALE = 0.5;
/** One pulse takes this long far away … and this long right at the landmark. */
const PULSE_SLOW_MS = 1400;
const PULSE_FAST_MS = 450;
const PULSE_GROWTH = 0.18;
const ICON_COLOR = "#111111";

type ProximityIndicatorProps = {
	/** 0 (edge of the radius) … 1 (at the landmark): how loud the music is. */
	level: number;
	/** False while paused or silent: the icon then fades away. */
	playing: boolean;
};

/**
 * A music icon that grows and pulses faster the closer the hiker gets, so
 * people who can't hear the soundwork can still feel they are getting closer.
 * Screen readers hear the same information as text.
 */
export default function ProximityIndicator({
	level,
	playing,
}: ProximityIndicatorProps) {
	const clamped = Math.min(1, Math.max(0, level));
	const [size] = useState(() => new Animated.Value(MIN_SCALE));
	const [pulse] = useState(() => new Animated.Value(0));
	const [opacity] = useState(() => new Animated.Value(0));
	const loop = useRef<Animated.CompositeAnimation | null>(null);
	// Pulse speed (and the spoken label) move in steps of 10 %, so they don't
	// restart on every GPS fix.
	const step = Math.round(clamped * 10) / 10;

	// Grow smoothly with the volume.
	useEffect(() => {
		Animated.spring(size, {
			toValue: MIN_SCALE + (1 - MIN_SCALE) * clamped,
			useNativeDriver: true,
			damping: 18,
			stiffness: 120,
		}).start();
	}, [clamped, size]);

	// Show while playing, fade out otherwise.
	useEffect(() => {
		Animated.timing(opacity, {
			toValue: playing ? 1 : 0,
			duration: 300,
			useNativeDriver: true,
		}).start();
	}, [playing, opacity]);

	useEffect(() => {
		loop.current?.stop();
		pulse.setValue(0);
		if (!playing) return;

		const half = (PULSE_SLOW_MS - (PULSE_SLOW_MS - PULSE_FAST_MS) * step) / 2;
		loop.current = Animated.loop(
			Animated.sequence([
				Animated.timing(pulse, {
					toValue: 1,
					duration: half,
					easing: Easing.out(Easing.quad),
					useNativeDriver: true,
				}),
				Animated.timing(pulse, {
					toValue: 0,
					duration: half,
					easing: Easing.in(Easing.quad),
					useNativeDriver: true,
				}),
			]),
		);
		loop.current.start();
		return () => loop.current?.stop();
	}, [playing, step, pulse]);

	const scale = Animated.multiply(
		size,
		pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1 + PULSE_GROWTH] }),
	);

	return (
		<View
			style={styles.box}
			accessible
			accessibilityRole="image"
			accessibilityLabel={
				playing ? `Muziek speelt, ${Math.round(step * 100)} procent luid` : "Geen muziek"
			}
		>
			<Animated.View style={{ opacity, transform: [{ scale }] }}>
				<Ionicons name="musical-notes" size={MAX_SIZE} color={ICON_COLOR} />
			</Animated.View>
		</View>
	);
}

const styles = StyleSheet.create({
	box: {
		width: MAX_SIZE,
		height: MAX_SIZE,
		alignItems: "center",
		justifyContent: "center",
	},
});
