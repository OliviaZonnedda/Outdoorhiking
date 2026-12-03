import { useMemo } from "react";
import { StyleSheet, View } from "react-native";

type Props = {
	/** Deterministic seed (the soundwork id) so the same soundwork always looks the same. */
	seed: string;
	/** 0 – 1 playback position. */
	progress: number;
	barCount?: number;
	height?: number;
	playedColor?: string;
	trackColor?: string;
};

/** FNV-1a hash, so every soundwork gets its own stable waveform. */
function hashSeed(seed: string): number {
	let hash = 2_166_136_261;
	for (let i = 0; i < seed.length; i++) {
		hash ^= seed.charCodeAt(i);
		hash = Math.imul(hash, 16_777_619);
	}
	return hash >>> 0;
}

/** xorshift32 → values in [0, 1). */
function createRandom(seed: string) {
	let state = hashSeed(seed) || 1;
	return () => {
		state ^= state << 13;
		state ^= state >>> 17;
		state ^= state << 5;
		state >>>= 0;
		return state / 4_294_967_296;
	};
}

function createBars(seed: string, barCount: number): number[] {
	const random = createRandom(seed);
	const bars: number[] = [];
	let smoothed = 0.5;

	for (let i = 0; i < barCount; i++) {
		smoothed = smoothed * 0.55 + random() * 0.45;
		// Taper both ends so it reads as a waveform, not static.
		const envelope = 0.5 + 0.5 * Math.sin((i / (barCount - 1)) * Math.PI);
		const value = smoothed * 1.55 * envelope;
		bars.push(Math.min(1, Math.max(0.14, value)));
	}

	return bars;
}

/**
 * Decorative, seed-based waveform that fills up with playback progress.
 * Purely visual — seeking is done with the skip buttons.
 */
export default function Waveform({
	seed,
	progress,
	barCount = 56,
	height = 62,
	playedColor = "#111111",
	trackColor = "rgba(17, 17, 17, 0.22)",
}: Props) {
	const bars = useMemo(() => createBars(seed, barCount), [seed, barCount]);
	const clamped = Math.min(
		1,
		Math.max(0, Number.isFinite(progress) ? progress : 0),
	);
	const playedBars = Math.round(clamped * barCount);

	return (
		<View
			style={[styles.waveform, { height }]}
			accessible
			accessibilityLabel="Waveform"
		>
			{bars.map((bar, index) => (
				<View
					key={index}
					style={{
						flex: 1,
						height: Math.max(3, bar * height),
						borderRadius: 2,
						backgroundColor: index < playedBars ? playedColor : trackColor,
					}}
				/>
			))}
		</View>
	);
}

const styles = StyleSheet.create({
	waveform: {
		flex: 1,
		flexDirection: "row",
		alignItems: "center",
		columnGap: 2,
	},
});
