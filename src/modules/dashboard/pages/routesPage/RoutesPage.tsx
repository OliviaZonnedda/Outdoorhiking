import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
	ActivityIndicator,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	View,
} from "react-native";
import {
	SafeAreaView,
	useSafeAreaInsets,
} from "react-native-safe-area-context";
import { setActiveTrack } from "@/modules/tracks/activeTrack";
import { startTrackSession } from "@/modules/tracks/trackSession";
import { TRACK_COLUMNS } from "@/modules/tracks/types";
import type { Track, TrackCategory } from "@/modules/tracks/types";
import { supabase } from "../../../../../supabase";

const CATEGORIES: { value: TrackCategory; label: string }[] = [
	{ value: "short", label: "Kort" },
	{ value: "medium", label: "Medium" },
	{ value: "long", label: "Lang" },
];

const DEFAULT_CATEGORY: TrackCategory = "medium";

/** Roughly the floating navbar's height, so the Start button clears it. */
const NAVBAR_CLEARANCE = 52 + 16;

export default function RoutesPage() {
	const insets = useSafeAreaInsets();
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

	const toggleSelected = (id: string) => {
		setSelectedId((current) => (current === id ? null : id));
	};

	return (
		<SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
			<View style={styles.header}>
				<Text style={styles.title}>Type Routes</Text>
				<Pressable
					style={({ pressed }) => [styles.close, pressed && styles.pressed]}
					onPress={() =>
						router.canGoBack() ? router.back() : router.replace("/")
					}
					hitSlop={8}
					accessibilityRole="button"
					accessibilityLabel="Sluiten"
				>
					<Text style={styles.closeText}>✕</Text>
				</Pressable>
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
							<Pressable
								key={track.id}
								style={({ pressed }) => [
									styles.card,
									isSelected && styles.cardSelected,
									pressed && styles.pressed,
								]}
								onPress={() => toggleSelected(track.id)}
								accessibilityRole="button"
								accessibilityState={{ selected: isSelected }}
							>
								<Text style={styles.cardTitle}>{track.name}</Text>
								<Text style={styles.cardMeta}>{track.duration_min} min</Text>
							</Pressable>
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
					{ paddingBottom: insets.bottom + NAVBAR_CLEARANCE + 6 },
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
	);
}

const styles = StyleSheet.create({
	container: { flex: 1, backgroundColor: "#fff" },
	pressed: { opacity: 0.75 },
	header: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		paddingHorizontal: 24,
		paddingTop: 20,
	},
	title: {
		fontFamily: "Poppins_700Bold_Italic",
		fontSize: 38,
		color: "#000",
	},
	close: {
		width: 56,
		height: 56,
		borderRadius: 28,
		borderWidth: 1.5,
		borderColor: "#000",
		alignItems: "center",
		justifyContent: "center",
		backgroundColor: "#fff",
	},
	closeText: { fontSize: 22, color: "#000" },
	filters: {
		flexDirection: "row",
		gap: 10,
		paddingHorizontal: 24,
		marginTop: 28,
	},
	pill: {
		flex: 1,
		paddingVertical: 10,
		borderRadius: 24,
		borderWidth: 1.5,
		borderColor: "#000",
		alignItems: "center",
		backgroundColor: "#fff",
	},
	pillActive: { backgroundColor: "#000" },
	pillText: {
		fontFamily: "Poppins_700Bold_Italic",
		fontSize: 18,
		color: "#000",
	},
	pillTextActive: { color: "#fff" },
	loading: { flex: 1 },
	list: { padding: 24, gap: 16 },
	card: {
		borderRadius: 30,
		borderWidth: 1.5,
		borderColor: "#000",
		paddingVertical: 18,
		paddingHorizontal: 24,
		gap: 2,
		backgroundColor: "#fff",
	},
	cardSelected: { backgroundColor: "#E8FB6A", borderColor: "#E8FB6A" },
	cardTitle: {
		fontFamily: "Poppins_600SemiBold",
		fontSize: 18,
		color: "#000",
	},
	cardMeta: {
		fontFamily: "Poppins_400Regular",
		fontSize: 15,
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
	footer: { paddingHorizontal: 24 },
	start: {
		height: 56,
		borderRadius: 28,
		alignItems: "center",
		justifyContent: "center",
	},
	startReady: { backgroundColor: "#000" },
	startLocked: { backgroundColor: "#e6e6e6" },
	startText: { fontFamily: "Poppins_600SemiBold", fontSize: 18 },
	startTextReady: { color: "#fff" },
	startTextLocked: { color: "#9a9a9a" },
});
