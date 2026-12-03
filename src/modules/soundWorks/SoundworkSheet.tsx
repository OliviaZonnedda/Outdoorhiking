import {
	type AudioPlayer,
	setAudioModeAsync,
	useAudioPlayer,
	useAudioPlayerStatus,
} from "expo-audio";
import { useEffect, useRef, useState } from "react";
import {
	Animated,
	Easing,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	useWindowDimensions,
	View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path, Polygon, Rect } from "react-native-svg";
import Waveform from "./Waveform";
import { dismissActiveSoundwork } from "./activeSoundwork";
import type { SoundworkMapItem } from "./types";

/** How much of the screen the sheet covers when open. */
const SHEET_HEIGHT_RATIO = 0.62;
const SKIP_SECONDS = 15;
/** Volume right at the edge of the radius, so walking in is audible straight away. */
const EDGE_VOLUME = 0.15;
/**
 * How long the volume takes to reach a new level, however far the hiker moved
 * since the last GPS fix. A fixed fade, much like an animated opacity.
 */
const VOLUME_FADE_MS = 800;

/**
 * Volume for a hiker `distance` meters from the soundwork: quiet at the edge of
 * its radius and full in the center, so the sound guides you as you walk in.
 */
function volumeForDistance(distance: number | null, radius: number): number {
	// Hand-opened from a pin: no live distance, so play at full volume.
	if (distance === null) return 1;
	const closeness = Math.min(
		1,
		Math.max(0, 1 - distance / Math.max(radius, 1)),
	);
	return EDGE_VOLUME + (1 - EDGE_VOLUME) * closeness;
}

/** expo-audio only exposes the volume as a setter, so keep the write in one place. */
function setPlayerVolume(player: AudioPlayer, volume: number) {
	player.volume = volume;
}

function formatTime(totalSeconds: number): string {
	const safe =
		Number.isFinite(totalSeconds) && totalSeconds > 0
			? Math.floor(totalSeconds)
			: 0;
	const minutes = Math.floor(safe / 60);
	return `${minutes}:${String(safe % 60).padStart(2, "0")}`;
}

type SoundworkSheetProps = {
	/** Soundwork the hiker walked into or tapped; null closes the sheet. */
	active: SoundworkMapItem | null;
	/** Last soundwork shown, so the card can slide out still showing its content. */
	displayed: SoundworkMapItem | null;
	/** Live distance to the active soundwork in meters; null when opened by hand. */
	distanceM: number | null;
};

/**
 * Card that slides up from below when the hiker walks into a soundwork's radius.
 * Rendered by the map screen (whose screen covers the whole app) and driven by
 * the shared store, so GPS and pin taps both simply publish to it.
 */
export default function SoundworkSheet({
	active,
	displayed,
	distanceM,
}: SoundworkSheetProps) {
	const { height: windowHeight } = useWindowDimensions();
	const insets = useSafeAreaInsets();
	const sheetHeight = Math.round(windowHeight * SHEET_HEIGHT_RATIO);

	const [translateY] = useState(() => new Animated.Value(sheetHeight + 80));

	const player = useAudioPlayer(null, { updateInterval: 250 });
	const status = useAudioPlayerStatus(player);
	const autoplayPending = useRef(false);

	useEffect(() => {
		setAudioModeAsync({ playsInSilentMode: true }).catch(() => {
			// Not fatal: playback still works, it just follows the silent switch.
		});
	}, []);

	// Slide in when a soundwork becomes active, slide out when it goes away.
	useEffect(() => {
		if (active) {
			Animated.spring(translateY, {
				toValue: 0,
				useNativeDriver: true,
				damping: 22,
				stiffness: 180,
				mass: 0.9,
			}).start();
			return;
		}

		Animated.timing(translateY, {
			toValue: sheetHeight + 80,
			duration: 240,
			easing: Easing.in(Easing.cubic),
			useNativeDriver: true,
		}).start();
	}, [active, sheetHeight, translateY]);

	// Load and auto-play the mp3; fade out and stop once the hiker leaves the radius.
	const activeId = active?.id;
	const audioUrl = active?.audio_url;

	const volumeTarget = active
		? volumeForDistance(distanceM, active.radius_m)
		: 0;

	// The player's volume follows an animated value, like an opacity fade: every
	// change glides over VOLUME_FADE_MS, no matter how big the jump was.
	const [volumeFade] = useState(() => new Animated.Value(0));

	useEffect(() => {
		const listener = volumeFade.addListener(({ value }) => {
			setPlayerVolume(player, Math.min(1, Math.max(0, value)));
		});

		return () => volumeFade.removeListener(listener);
	}, [volumeFade, player]);

	useEffect(() => {
		if (!activeId || !audioUrl) return;

		autoplayPending.current = true;
		player.replace({ uri: audioUrl });
		// Start from silence and fade up, so walking in never starts mid-volume.
		volumeFade.setValue(0);

		try {
			player.play();
		} catch {
			// Some platforms only start once loaded; the isLoaded effect retries.
		}
	}, [activeId, audioUrl, player, volumeFade]);

	// Fade towards the distance-based target. Re-runs when the target moves or a
	// new soundwork loads, always from wherever the volume currently is.
	useEffect(() => {
		Animated.timing(volumeFade, {
			toValue: volumeTarget,
			duration: VOLUME_FADE_MS,
			easing: Easing.inOut(Easing.quad),
			useNativeDriver: false,
		}).start();
	}, [volumeTarget, activeId, volumeFade]);

	// Left the radius: let the fade reach silence first, then stop the audio.
	useEffect(() => {
		if (activeId) return;

		const timer = setTimeout(() => {
			try {
				player.pause();
			} catch {
				// Already released — nothing to stop.
			}
		}, VOLUME_FADE_MS + 100);

		return () => clearTimeout(timer);
	}, [activeId, player]);

	// Stop playback if the map screen itself goes away.
	useEffect(() => {
		return () => {
			try {
				player.pause();
			} catch {
				// Already released — nothing to stop.
			}
		};
	}, [player]);

	// Retry the autoplay once the source has actually loaded.
	useEffect(() => {
		if (!autoplayPending.current || !status.isLoaded) return;
		autoplayPending.current = false;
		player.play();
	}, [status.isLoaded, player]);

	const duration =
		status.duration > 0 ? status.duration : (displayed?.duration_s ?? 0);
	const currentTime = status.currentTime;
	const progress = duration > 0 ? currentTime / duration : 0;

	const togglePlayback = () => {
		autoplayPending.current = false;
		if (status.playing) {
			player.pause();
			return;
		}
		if (status.didJustFinish) player.seekTo(0);
		player.play();
	};

	const skipBy = (seconds: number) => {
		const target = Math.min(Math.max(currentTime + seconds, 0), duration);
		player.seekTo(target).catch(() => {
			// Seeking can fail while buffering; the next tap will work.
		});
	};

	return (
		<Animated.View
			style={[
				styles.sheet,
				{
					height: sheetHeight,
					paddingBottom: insets.bottom + 16,
					transform: [{ translateY }],
				},
			]}
			pointerEvents={active ? "auto" : "none"}
		>
			{displayed ? (
				<>
					<View style={styles.header}>
						<View style={styles.titleBlock}>
							<Text style={styles.title} numberOfLines={2}>
								{displayed.title} – {displayed.sound_number}
							</Text>
							{displayed.artist ? (
								<Text style={styles.artist} numberOfLines={1}>
									{displayed.artist}
								</Text>
							) : null}
						</View>

						<Pressable
							onPress={dismissActiveSoundwork}
							style={styles.closeButton}
							accessibilityRole="button"
							accessibilityLabel="Close soundwork"
							hitSlop={8}
						>
							<Svg width={15} height={15} viewBox="0 0 16 16">
								<Path
									d="M2 2 L14 14 M14 2 L2 14"
									stroke="#ffffff"
									strokeWidth={2.4}
									strokeLinecap="round"
								/>
							</Svg>
						</Pressable>
					</View>

					<View style={styles.waveformRow}>
						<Text style={styles.time}>{formatTime(currentTime)}</Text>
						<Waveform seed={displayed.id} progress={progress} height={62} />
						<Text style={styles.time}>{formatTime(duration)}</Text>
					</View>

					<View style={styles.controls}>
						<Pressable
							onPress={() => skipBy(-SKIP_SECONDS)}
							style={styles.skipButton}
							accessibilityRole="button"
							accessibilityLabel={`Back ${SKIP_SECONDS} seconds`}
							hitSlop={8}
						>
							<SkipIcon direction="back" />
						</Pressable>

						<Pressable
							onPress={togglePlayback}
							style={styles.playButton}
							accessibilityRole="button"
							accessibilityLabel={status.playing ? "Pause" : "Play"}
						>
							{status.playing ? <PauseIcon /> : <PlayIcon />}
						</Pressable>

						<Pressable
							onPress={() => skipBy(SKIP_SECONDS)}
							style={styles.skipButton}
							accessibilityRole="button"
							accessibilityLabel={`Forward ${SKIP_SECONDS} seconds`}
							hitSlop={8}
						>
							<SkipIcon direction="forward" />
						</Pressable>
					</View>

					{status.error ? (
						<Text style={styles.audioError}>{status.error}</Text>
					) : null}

					{displayed.description ? (
						<ScrollView
							style={styles.description}
							contentContainerStyle={styles.descriptionContent}
							showsVerticalScrollIndicator={false}
						>
							<Text style={styles.descriptionText}>
								{displayed.description}
							</Text>
						</ScrollView>
					) : null}
				</>
			) : null}
		</Animated.View>
	);
}

function PlayIcon() {
	return (
		<Svg width={24} height={24} viewBox="0 0 24 24">
			<Polygon points="7,4 21,12 7,20" fill="#111111" />
		</Svg>
	);
}

function PauseIcon() {
	return (
		<Svg width={24} height={24} viewBox="0 0 24 24">
			<Rect x={5} y={4} width={4.5} height={16} rx={1.6} fill="#111111" />
			<Rect x={14.5} y={4} width={4.5} height={16} rx={1.6} fill="#111111" />
		</Svg>
	);
}

function SkipIcon({ direction }: { direction: "back" | "forward" }) {
	return (
		<Svg width={28} height={28} viewBox="0 0 24 24">
			<Rect
				x={3}
				y={4}
				width={2.6}
				height={16}
				rx={1.2}
				fill="#111111"
				transform={
					direction === "forward" ? "translate(24,0) scale(-1,1)" : undefined
				}
			/>
			<Polygon
				points="21,4 21,20 7,12"
				fill="#111111"
				transform={
					direction === "forward" ? "translate(24,0) scale(-1,1)" : undefined
				}
			/>
		</Svg>
	);
}

const styles = StyleSheet.create({
	sheet: {
		position: "absolute",
		left: 0,
		right: 0,
		bottom: 0,
		backgroundColor: "#E8FB6A",
		borderTopLeftRadius: 32,
		borderTopRightRadius: 32,
		paddingHorizontal: 24,
		paddingTop: 24,
		boxShadow: "0px -6px 24px rgba(0, 0, 0, 0.18)",
		zIndex: 20,
		elevation: 20,
	},
	header: {
		flexDirection: "row",
		alignItems: "flex-start",
	},
	titleBlock: { flex: 1, paddingRight: 12 },
	title: {
		fontSize: 26,
		lineHeight: 31,
		fontWeight: "800",
		fontStyle: "italic",
		letterSpacing: -0.4,
		color: "#111111",
	},
	artist: {
		marginTop: 4,
		fontSize: 16,
		color: "#111111",
		opacity: 0.72,
	},
	closeButton: {
		width: 44,
		height: 44,
		borderRadius: 22,
		backgroundColor: "#111111",
		alignItems: "center",
		justifyContent: "center",
	},
	waveformRow: {
		marginTop: 26,
		flexDirection: "row",
		alignItems: "center",
		columnGap: 12,
	},
	time: {
		fontSize: 13,
		fontWeight: "700",
		fontVariant: ["tabular-nums"],
		color: "#111111",
	},
	controls: {
		marginTop: 22,
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "center",
		columnGap: 34,
	},
	skipButton: {
		width: 44,
		height: 44,
		alignItems: "center",
		justifyContent: "center",
	},
	playButton: {
		width: 64,
		height: 64,
		borderRadius: 32,
		backgroundColor: "#ffffff",
		alignItems: "center",
		justifyContent: "center",
		boxShadow: "0px 4px 12px rgba(0, 0, 0, 0.16)",
		elevation: 4,
	},
	audioError: {
		marginTop: 12,
		fontSize: 12,
		color: "#8a1414",
	},
	description: { flex: 1, marginTop: 22 },
	descriptionContent: { paddingBottom: 8 },
	descriptionText: {
		fontSize: 15,
		lineHeight: 22,
		color: "#111111",
		opacity: 0.85,
	},
});
