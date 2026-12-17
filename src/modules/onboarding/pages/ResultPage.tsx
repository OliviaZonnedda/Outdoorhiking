import { useActiveTrack } from "@/modules/tracks/activeTrack";
import type { Track } from "@/modules/tracks/types";
import { Redirect, router } from "expo-router";
import { useEffect, useState } from "react";
import {
	Pressable,
	StyleSheet,
	Text,
	useWindowDimensions,
	View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { supabase } from "../../../../supabase";
import LocationSvg from "../../dashboard/components/icons/distance_pin.svg";
import ClockSvg from "../../dashboard/components/icons/klok_icon.svg";
import LineResult from "../../dashboard/components/icons/lineIcons/onboardingvierdepagina_lijn.svg";
import PinLineDesign from "../../dashboard/components/icons/onboardingIcons/pin_line_design.svg";
import OptionPinIcon from "../components/OptionPinIcon";
import {
	PrimaryButton,
	YELLOW,
} from "../components/OnboardingUI";
import { completeOnboarding } from "../onboardingStore";

const DISTANCE_LABELS: Record<Track["distance"], string> = {
	short: "Kort",
	medium: "Gemiddeld",
	long: "Lang",
};

/** De lijn-SVG heeft een viewBox van 401 x 445 en is ontworpen op 393 breed. */
const LINE_RATIO = 445 / 401;
const LINE_WIDTH_SCALE = 401 / 393;
const LINE_TOP = 0.365;
const FALLBACK_SOUNDWORK_COUNT = 10;

function BackArrow() {
	return (
		<Svg width={16} height={16} viewBox="0 0 16 16" fill="none">
			<Path
				d="M14 8H2M7 3L2 8l5 5"
				stroke="#000"
				strokeWidth={1.5}
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
		</Svg>
	);
}

export default function ResultPage() {
	const track = useActiveTrack();
	const { width, height } = useWindowDimensions();
	const [soundworkCount, setSoundworkCount] = useState<number | null>(null);

	// Tel de geluidswerken van de gekozen wandeling.
	useEffect(() => {
		if (!track) return;

		let cancelled = false;

		supabase
			.from("track_soundworks")
			.select("*", { count: "exact", head: true })
			.eq("track_id", track.id)
			.then(({ count }) => {
				if (!cancelled && typeof count === "number") setSoundworkCount(count);
			});

		return () => {
			cancelled = true;
		};
	}, [track]);

	if (!track) return <Redirect href="/onboarding/time" />;

	const walk = {
		title: track.name,
		minutes: `± ${track.duration_min} min.`,
		distance: DISTANCE_LABELS[track.distance],
		text: track.description ?? "",
	};
	const count = soundworkCount ?? FALLBACK_SOUNDWORK_COUNT;
	const lineWidth = width * LINE_WIDTH_SCALE;
	const lineHeight = lineWidth * LINE_RATIO;

	const startWalk = () => {
		completeOnboarding();
		router.replace("/onboarding/walk");
	};

	return (
		<View style={styles.screen}>
			<View
				style={[styles.lineWrap, { top: height * LINE_TOP }]}
				pointerEvents="none"
			>
				<LineResult width={lineWidth} height={lineHeight} />
			</View>

			<SafeAreaView style={styles.safe}>
				<View style={styles.content}>
					<Pressable
						onPress={() => router.back()}
						hitSlop={10}
						accessibilityRole="button"
						accessibilityLabel="Terug"
						style={({ pressed }) => [styles.back, pressed && styles.pressed]}
					>
						<BackArrow />
						<Text style={styles.backText}>Terug</Text>
					</Pressable>

					<Text style={styles.title}>
						{"Klaar om op\nontdekking te\ngaan?"}
					</Text>
					<Text style={styles.subtitle}>
						Voor de beste luisterervaring raden we aan om een koptelefoon of
						oortjes te gebruiken.
					</Text>

					<View style={styles.card}>
						<View style={styles.cardTexts}>
							<Text style={styles.cardTitle}>{walk.title}</Text>

							<View style={styles.meta}>
								<View style={styles.metaItem}>
									<ClockSvg width={11} height={11} />
									<Text style={styles.metaText}>{walk.minutes}</Text>
								</View>
								<View style={styles.metaItem}>
									<LocationSvg width={12} height={12} />
									<Text style={styles.metaText}>{walk.distance}</Text>
								</View>
								<View style={styles.metaItem}>
									<OptionPinIcon active height={15} />
									<Text style={styles.metaText}>{count}</Text>
								</View>
							</View>

							<Text style={styles.cardText}>{walk.text}</Text>
						</View>

						<View style={styles.pins} pointerEvents="none">
							<PinLineDesign width={87} height={76} style={styles.pinLine} />
						</View>
					</View>

					<View style={styles.spacer} />

					<PrimaryButton label="Start jouw wandeling" onPress={startWalk} />
				</View>
			</SafeAreaView>
		</View>
	);
}

const styles = StyleSheet.create({
	screen: { flex: 1, backgroundColor: YELLOW },
	safe: { flex: 1 },
	lineWrap: { position: "absolute", left: 0, right: 0 },
	content: {
		flex: 1,
		paddingHorizontal: 24,
		paddingTop: 18,
		paddingBottom: 24,
	},
	back: {
		alignSelf: "flex-end",
		flexDirection: "row",
		alignItems: "center",
		gap: 7,
		paddingVertical: 4,
	},
	backText: { fontFamily: "Poppins_400Regular", fontSize: 16, color: "#000" },
	pressed: { opacity: 0.75 },
	title: {
		marginTop: 36,
		fontFamily: "Poppins_400Regular",
		fontSize: 42,
		lineHeight: 50,
		color: "#000",
	},
	subtitle: {
		marginTop: 28,
		maxWidth: 300,
		fontFamily: "Poppins_400Regular",
		fontSize: 15,
		lineHeight: 22,
		color: "#000",
	},
	card: {
		marginTop: 56,
		minHeight: 88,
		borderRadius: 44,
		borderWidth: 1,
		borderColor: "#000",
		backgroundColor: "#fff",
		overflow: "hidden",
		justifyContent: "center",
	},
	cardTexts: {
		paddingLeft: 26,
		paddingRight: 98,
		paddingVertical: 14,
	},
	cardTitle: {
		fontFamily: "Poppins_600SemiBold",
		fontSize: 17,
		color: "#000",
	},
	meta: {
		flexDirection: "row",
		alignItems: "center",
		gap: 14,
		marginTop: 3,
	},
	metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
	metaText: { fontFamily: "Poppins_400Regular", fontSize: 10, color: "#000" },
	cardText: {
		marginTop: 7,
		fontFamily: "Poppins_400Regular",
		fontSize: 10,
		lineHeight: 14,
		color: "#000",
	},
	pins: {
		position: "absolute",
		right: 0,
		top: 0,
		bottom: 0,
		width: 96,
	},
	pinLine: { position: "absolute", right: 0, bottom: 0 },
	spacer: { flex: 1 },
});
