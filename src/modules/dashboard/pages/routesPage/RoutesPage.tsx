import { YELLOW } from "@/modules/onboarding/components/OnboardingUI";
import OptionPinIcon from "@/modules/onboarding/components/OptionPinIcon";
import { setActiveTrack } from "@/modules/tracks/activeTrack";
import { startTrackSession } from "@/modules/tracks/trackSession";
import { TRACK_COLUMNS } from "@/modules/tracks/types";
import type { Track, TrackCategory } from "@/modules/tracks/types";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
	ActivityIndicator,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	useWindowDimensions,
	View,
} from "react-native";
import {
	SafeAreaView,
	useSafeAreaInsets,
} from "react-native-safe-area-context";
import { supabase } from "../../../../../supabase";
import LocationSvg from "../../components/icons/distance_pin.svg";
import ClockSvg from "../../components/icons/klok_icon.svg";
import LineChooseWalk from "../../components/icons/lineIcons/kiesjewandeling_lijn.svg";

const CATEGORIES: { value: TrackCategory; label: string }[] = [
	{ value: "short", label: "Kort" },
	{ value: "medium", label: "Medium" },
	{ value: "long", label: "Lang" },
];

const DEFAULT_CATEGORY: TrackCategory = "medium";

/** Ruimte onder de Start-knop voor de zwevende navbar. */
const NAVBAR_CLEARANCE = 90;
/** De lijn-SVG heeft een viewBox van 393 x 437. */
const LINE_RATIO = 437 / 393;
const LINE_TOP = 0.273;

function RouteCard({
	track,
	selected,
	onPress,
}: {
	track: Track;
	selected: boolean;
	onPress: () => void;
}) {
	const categoryLabel =
		CATEGORIES.find((option) => option.value === track.distance)?.label ?? "";

	return (
		<Pressable
			style={({ pressed }) => [
				styles.card,
				selected && styles.cardSelected,
				pressed && styles.pressed,
			]}
			onPress={onPress}
			accessibilityRole="button"
			accessibilityState={{ selected }}
		>
			<View style={styles.cardPin}>
				<OptionPinIcon active={selected} height={34} />
			</View>

			<View style={styles.cardTexts}>
				<Text style={styles.cardTitle}>{track.name}</Text>

				<View style={styles.meta}>
					<View style={styles.metaItem}>
						<ClockSvg width={11} height={11} />
						<Text style={styles.metaText}>± {track.duration_min} min.</Text>
					</View>
					<View style={styles.metaItem}>
						<LocationSvg width={12} height={12} />
						<Text style={styles.metaText}>{categoryLabel}</Text>
					</View>
				</View>

				{track.description ? (
					<Text style={styles.cardText}>{track.description}</Text>
				) : null}
			</View>
		</Pressable>
	);
}

export default function RoutesPage() {
	const insets = useSafeAreaInsets();
	const { width, height } = useWindowDimensions();
	const [tracks, setTracks] = useState<Track[]>([]);
	const [category, setCategory] = useState<TrackCategory>(DEFAULT_CATEGORY);
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");

	useEffect(() => {
		supabase
			.from("tracks")
			.select(TRACK_COLUMNS)
			.order("name")
			.then(({ data, error }) => {
				if (error) setError(error.message);
				else setTracks(data as Track[]);
				setLoading(false);
			});
	}, []);

	const visible = tracks.filter((track) => track.distance === category);
	const selectedTrack = tracks.find((track) => track.id === selectedId) ?? null;
	const lineHeight = width * LINE_RATIO;

	const toggleSelected = (id: string) => {
		setSelectedId((current) => (current === id ? null : id));
	};

	return (
		<View style={styles.container}>
			<View
				style={[styles.lineWrap, { top: height * LINE_TOP }]}
				pointerEvents="none"
			>
				<LineChooseWalk width={width} height={lineHeight} />
			</View>

			<SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
				<View style={styles.header}>
					<Text style={styles.title}>{"Kies je\nwandeling"}</Text>
				</View>

				<View style={styles.filters}>
					{CATEGORIES.map((option) => {
						const isPicked = option.value === category;

						return (
							<Pressable
								key={option.value}
								style={[styles.pill, isPicked && styles.pillActive]}
								onPress={() => setCategory(option.value)}
								accessibilityRole="button"
								accessibilityState={{ selected: isPicked }}
							>
								<Text
									style={[styles.pillText, isPicked && styles.pillTextActive]}
								>
									{option.label}
								</Text>
							</Pressable>
						);
					})}
				</View>

				{loading ? (
					<ActivityIndicator style={styles.loading} />
				) : (
					<ScrollView
						contentContainerStyle={styles.list}
						showsVerticalScrollIndicator={false}
					>
						{error !== "" && <Text style={styles.error}>{error}</Text>}

						{visible.map((track) => {
							const isSelected = track.id === selectedId;

							return (
								<RouteCard
									key={track.id}
									track={track}
									selected={isSelected}
									onPress={() => toggleSelected(track.id)}
								/>
							);
						})}

						{error === "" && visible.length === 0 && (
							<Text style={styles.empty}>Nog geen routes in deze categorie.</Text>
						)}
					</ScrollView>
				)}

				<View
					style={[
						styles.footer,
						{ paddingBottom: insets.bottom + NAVBAR_CLEARANCE },
					]}
				>
					<Pressable
						style={({ pressed }) => [
							styles.start,
							selectedId ? styles.startReady : styles.startLocked,
							pressed && selectedId ? styles.pressed : null,
						]}
						disabled={!selectedTrack}
						onPress={() => {
							if (!selectedTrack) return;
							setActiveTrack(selectedTrack);
							startTrackSession(selectedTrack);
							router.push("/map");
						}}
						accessibilityRole="button"
						accessibilityState={{ disabled: !selectedId }}
					>
						<Text
							style={[
								styles.startText,
								selectedId ? styles.startTextReady : styles.startTextLocked,
							]}
						>
							Start
						</Text>
					</Pressable>
				</View>
			</SafeAreaView>
		</View>
	);
}

const styles = StyleSheet.create({
	container: { flex: 1, backgroundColor: "#fff" },
	safe: { flex: 1 },
	lineWrap: { position: "absolute", left: 0, right: 0 },
	pressed: { opacity: 0.75 },
	header: {
		paddingHorizontal: 20,
		paddingTop: 58,
	},
	title: {
		fontFamily: "Poppins_400Regular",
		fontSize: 42,
		lineHeight: 50,
		color: "#000",
	},
	filters: {
		flexDirection: "row",
		gap: 12,
		paddingHorizontal: 20,
		marginTop: 24,
	},
	pill: {
		flex: 1,
		height: 34,
		borderRadius: 17,
		borderWidth: 1,
		borderColor: "#000",
		alignItems: "center",
		justifyContent: "center",
		backgroundColor: "#fff",
	},
	pillActive: { backgroundColor: "#000" },
	pillText: {
		fontFamily: "Poppins_600SemiBold",
		fontSize: 14,
		color: "#000",
	},
	pillTextActive: { color: "#fff" },
	loading: { flex: 1 },
	list: {
		paddingHorizontal: 20,
		paddingTop: 46,
		paddingBottom: 12,
		gap: 20,
	},
	card: {
		flexDirection: "row",
		alignItems: "center",
		minHeight: 88,
		borderRadius: 44,
		borderWidth: 1,
		borderColor: "#000",
		backgroundColor: "#fff",
		paddingLeft: 20,
		paddingRight: 16,
		paddingVertical: 14,
		gap: 16,
	},
	cardSelected: {
		backgroundColor: YELLOW,
		borderColor: YELLOW,
	},
	cardPin: { width: 22, alignItems: "center" },
	cardTexts: { flex: 1 },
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
	metaText: {
		fontFamily: "Poppins_400Regular",
		fontSize: 10,
		color: "#000",
	},
	cardText: {
		marginTop: 6,
		fontFamily: "Poppins_400Regular",
		fontSize: 10,
		lineHeight: 14,
		color: "#000",
	},
	empty: {
		fontFamily: "Poppins_400Regular",
		fontSize: 15,
		color: "#555",
	},
	error: {
		fontFamily: "Poppins_400Regular",
		fontSize: 15,
		color: "#b00020",
	},
	footer: { paddingHorizontal: 20 },
	start: {
		height: 50,
		borderRadius: 25,
		alignItems: "center",
		justifyContent: "center",
	},
	startReady: { backgroundColor: "#000" },
	startLocked: { backgroundColor: "#e6e6e6" },
	startText: { fontFamily: "Poppins_400Regular", fontSize: 18 },
	startTextReady: { color: "#fff" },
	startTextLocked: { color: "#9a9a9a" },
});
