import { YELLOW } from "@/modules/onboarding/components/OnboardingUI";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
	ActivityIndicator,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	TextInput,
	useWindowDimensions,
	View,
} from "react-native";
import {
	SafeAreaView,
	useSafeAreaInsets,
} from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { supabase } from "../../../../../supabase";
import { getDeviceUserId } from "@/modules/tracks/deviceUser";
import ClockSvg from "../../components/icons/klok_icon.svg";
import LocationSvg from "../../components/icons/distance_pin.svg";
import ProfileActiveSvg from "../../components/icons/navbarIcons/profile_active_icon.svg";
import LineProfile from "../../components/icons/profiel_lijn.svg";

/** Ruimte onder de inhoud voor de zwevende navbar. */
const NAVBAR_CLEARANCE = 96;

const DEFAULT_NAME = "Bezoeker";
const NAME_STORAGE_KEY = "profile.name";

/** De lijn-SVG heeft een viewBox van 402 x 535. */
const LINE_RATIO = 535 / 402;
const LINE_WIDTH_SCALE = (402 / 393) * 1.024;
const LINE_TOP = 0.364;
const LINE_LEFT = -0.024;

/** Eén afgeronde wandeling uit Supabase (track_sessions). */
type CompletedWalk = {
	id: string;
	track_id: string | null;
	track_name: string;
	duration_s: number | null;
	distance_m: number | null;
	soundwork_count: number | null;
	finished_at: string;
};

function formatDuration(seconds: number | null) {
	const minutes = Math.max(1, Math.round((seconds ?? 0) / 60));
	return `± ${minutes} min.`;
}

function formatDistance(meters: number | null) {
	const value = meters ?? 0;
	if (value >= 1000) {
		return `${(value / 1000).toFixed(1).replace(".", ",")} km`;
	}
	return `${Math.round(value)} m`;
}

function formatDate(iso: string) {
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return "";
	const day = String(date.getDate()).padStart(2, "0");
	const month = String(date.getMonth() + 1).padStart(2, "0");
	return `${day}/${month}/${date.getFullYear()}`;
}

function formatKm(meters: number) {
	const km = meters / 1000;
	return Number.isInteger(km) ? String(km) : km.toFixed(1).replace(".", ",");
}

function PencilIcon() {
	return (
		<Svg width={16} height={16} viewBox="0 0 18 18" fill="none">
			<Path
				d="M3 15l1-4L13 2l3 3L7 14l-4 1z"
				stroke="#000"
				strokeWidth={1.4}
				strokeLinejoin="round"
			/>
			<Path d="M11.5 3.5l3 3" stroke="#000" strokeWidth={1.4} />
		</Svg>
	);
}

function StatBox({ value, label }: { value: string; label: string }) {
	return (
		<View style={styles.stat}>
			<View style={styles.statBox}>
				<Text style={styles.statValue}>{value}</Text>
			</View>
			<Text style={styles.statLabel}>{label}</Text>
		</View>
	);
}

export default function ProfilePage() {
	const insets = useSafeAreaInsets();
	const { width, height } = useWindowDimensions();
	const lineWidth = width * LINE_WIDTH_SCALE;
	const lineHeight = lineWidth * LINE_RATIO;
	const [name, setName] = useState(DEFAULT_NAME);
	const [draftName, setDraftName] = useState(DEFAULT_NAME);
	const [editingName, setEditingName] = useState(false);
	const [walks, setWalks] = useState<CompletedWalk[]>([]);
	const [descriptions, setDescriptions] = useState<Record<string, string>>(
		{},
	);
	const [walksLoading, setWalksLoading] = useState(true);
	const [walksError, setWalksError] = useState("");

	useEffect(() => {
		let active = true;

		const loadWalks = async () => {
			const userId = await getDeviceUserId();
			const { data, error } = await supabase
				.from("track_sessions")
				.select(
					"id, track_id, track_name, duration_s, distance_m, soundwork_count, finished_at",
				)
				.eq("user_id", userId)
				.not("finished_at", "is", null)
				.order("finished_at", { ascending: false });

			if (!active) return;

			if (error) {
				setWalksError(error.message);
				setWalksLoading(false);
				return;
			}

			const sessions = (data ?? []) as CompletedWalk[];
			setWalks(sessions);
			setWalksError("");

			const trackIds = Array.from(
				new Set(
					sessions
						.map((walk) => walk.track_id)
						.filter((id): id is string => id !== null),
				),
			);

			if (trackIds.length > 0) {
				const { data: trackRows } = await supabase
					.from("tracks")
					.select("id, description")
					.in("id", trackIds);

				if (!active) return;

				const map: Record<string, string> = {};
				for (const row of (trackRows ?? []) as {
					id: string;
					description: string | null;
				}[]) {
					if (row.description) map[row.id] = row.description;
				}
				setDescriptions(map);
			}

			setWalksLoading(false);
		};

		loadWalks().catch(() => {
			if (!active) return;
			setWalksError("Wandelingen konden niet worden geladen.");
			setWalksLoading(false);
		});

		return () => {
			active = false;
		};
	}, []);

	const totalSoundworks = walks.reduce(
		(sum, walk) => sum + (walk.soundwork_count ?? 0),
		0,
	);
	const totalMeters = walks.reduce(
		(sum, walk) => sum + (walk.distance_m ?? 0),
		0,
	);

	useEffect(() => {
		AsyncStorage.getItem(NAME_STORAGE_KEY)
			.then((stored) => {
				if (!stored) return;
				setName(stored);
				setDraftName(stored);
			})
			.catch(() => {
				// De naam blijft dan gewoon "Bezoeker".
			});
	}, []);

	const saveName = () => {
		const nextName = draftName.trim() || DEFAULT_NAME;
		setName(nextName);
		setDraftName(nextName);
		setEditingName(false);
		AsyncStorage.setItem(NAME_STORAGE_KEY, nextName).catch(() => {
			// Opslaan mislukt: de naam blijft wel zichtbaar in deze sessie.
		});
	};

	return (
		<View style={styles.container}>
			<View
				style={[
					styles.lineWrap,
					{ top: height * LINE_TOP, left: width * LINE_LEFT },
				]}
				pointerEvents="none"
			>
				<LineProfile width={lineWidth} height={lineHeight} />
			</View>

			<SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
				<ScrollView
					contentContainerStyle={[
						styles.content,
						{ paddingBottom: insets.bottom + NAVBAR_CLEARANCE },
					]}
					showsVerticalScrollIndicator={false}
				>
					<Text style={styles.title}>Profiel</Text>

					<View style={styles.avatar}>
						<ProfileActiveSvg width={98} height={98} />
					</View>

					<View style={styles.bezoekerCard}>
						<View style={styles.bezoekerHeader}>
							{editingName ? (
								<TextInput
									autoFocus
									value={draftName}
									onChangeText={setDraftName}
									onSubmitEditing={saveName}
									onBlur={saveName}
									selectTextOnFocus
									maxLength={24}
									returnKeyType="done"
									placeholder={DEFAULT_NAME}
									placeholderTextColor="#777"
									accessibilityLabel="Je naam"
									style={styles.nameInput}
								/>
							) : (
								<Text style={styles.bezoekerTitle}>{name}</Text>
							)}
							<Pressable
								hitSlop={10}
								accessibilityRole="button"
								accessibilityLabel={
									editingName ? "Naam opslaan" : "Profiel aanpassen"
								}
								style={({ pressed }) => pressed && styles.pressed}
								onPress={() => {
									if (editingName) saveName();
									else setEditingName(true);
								}}
							>
								<PencilIcon />
							</Pressable>
						</View>

						<View style={styles.stats}>
							<StatBox value={String(walks.length)} label="Wandelingen" />
							<StatBox
								value={String(totalSoundworks)}
								label="Geluidswerken"
							/>
							<StatBox value={formatKm(totalMeters)} label="km gewandeld" />
						</View>
					</View>

					<Text style={styles.sectionTitle}>Wandelingen</Text>

					<View style={styles.walkList}>
						{walksLoading && (
							<ActivityIndicator style={styles.walksMessage} />
						)}

						{!walksLoading && walksError !== "" && (
							<Text style={styles.walksMessage}>{walksError}</Text>
						)}

						{!walksLoading && walksError === "" && walks.length === 0 && (
							<Text style={styles.walksMessage}>
								Je hebt nog geen wandelingen afgerond.
							</Text>
						)}

						{walks.map((walk) => {
							const description = walk.track_id
								? descriptions[walk.track_id]
								: undefined;

							return (
								<Pressable
									key={walk.id}
									accessibilityRole="button"
									accessibilityLabel={`Bekijk geluidswerken van ${walk.track_name}`}
									style={({ pressed }) => [
										styles.walkCard,
										pressed && styles.pressed,
									]}
									onPress={() => router.push("/profileDetail")}
								>
									<View style={styles.walkTop}>
										<View style={styles.walkInfo}>
											<Text style={styles.walkTitle}>
												{walk.track_name}
											</Text>
											<View style={styles.meta}>
												<View style={styles.metaItem}>
													<ClockSvg width={11} height={11} />
													<Text style={styles.metaText}>
														{formatDuration(walk.duration_s)}
													</Text>
												</View>
												<View style={styles.metaItem}>
													<LocationSvg width={11} height={11} />
													<Text style={styles.metaText}>
														{formatDistance(walk.distance_m)}
													</Text>
												</View>
											</View>
										</View>
										<Text style={styles.walkDate}>
											{formatDate(walk.finished_at)}
										</Text>
									</View>
									{description ? (
										<Text style={styles.walkText}>{description}</Text>
									) : null}
								</Pressable>
							);
						})}
					</View>

					<Pressable
						hitSlop={8}
						accessibilityRole="link"
						accessibilityLabel="Tracking en privacy"
						style={({ pressed }) => [
							styles.privacyLinkWrap,
							pressed && styles.pressed,
						]}
						onPress={() => router.push("/tracking")}
					>
						<Text style={styles.privacyLink}>Tracking en privacy</Text>
					</Pressable>
				</ScrollView>
			</SafeAreaView>
		</View>
	);
}

const styles = StyleSheet.create({
	container: { flex: 1, backgroundColor: YELLOW },
	safe: { flex: 1 },
	lineWrap: { position: "absolute" },
	pressed: { opacity: 0.75 },
	content: {
		paddingHorizontal: 20,
		paddingTop: 18,
	},
	title: {
		fontFamily: "Poppins_400Regular",
		fontSize: 40,
		lineHeight: 50,
		color: "#000",
		textAlign: "center",
	},
	avatar: {
		alignItems: "center",
		marginTop: 10,
		marginBottom: -16,
	},
	bezoekerCard: {
		backgroundColor: "#fff",
		borderRadius: 34,
		paddingHorizontal: 22,
		paddingTop: 18,
		paddingBottom: 18,
	},
	bezoekerHeader: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
	},
	bezoekerTitle: {
		fontFamily: "Poppins_600SemiBold",
		fontSize: 18,
		color: "#000",
	},
	nameInput: {
		flex: 1,
		marginRight: 10,
		paddingVertical: 0,
		paddingHorizontal: 0,
		borderBottomWidth: 1,
		borderBottomColor: "#000",
		fontFamily: "Poppins_600SemiBold",
		fontSize: 18,
		color: "#000",
	},
	stats: {
		flexDirection: "row",
		gap: 10,
		marginTop: 14,
	},
	stat: { flex: 1, alignItems: "center" },
	statBox: {
		width: "100%",
		height: 62,
		borderWidth: 1,
		borderColor: "#000",
		borderRadius: 14,
		alignItems: "center",
		justifyContent: "center",
	},
	statValue: {
		fontFamily: "Poppins_400Regular",
		fontSize: 22,
		color: "#000",
	},
	statLabel: {
		marginTop: 6,
		fontFamily: "Poppins_400Regular",
		fontSize: 10,
		color: "#000",
		textAlign: "center",
	},
	sectionTitle: {
		marginTop: 26,
		marginHorizontal: 6,
		fontFamily: "Poppins_400Regular",
		fontSize: 24,
		lineHeight: 32,
		color: "#000",
	},
	  walkList: {
    marginTop: 18,
    gap: 12,
  },
  walksMessage: {
    fontFamily: "Poppins_400Regular",
    fontSize: 13,
    color: "#000",
    textAlign: "center",
    paddingVertical: 12,
  },
	walkCard: {
		borderWidth: 1,
		borderColor: "#000",
		borderRadius: 30,
		backgroundColor: "#fff",
		paddingHorizontal: 18,
		paddingVertical: 12,
	},
	walkTop: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		gap: 10,
	},
	walkInfo: { flex: 1 },
	walkTitle: {
		fontFamily: "Poppins_600SemiBold",
		fontSize: 16,
		color: "#000",
	},
	meta: {
		flexDirection: "row",
		alignItems: "center",
		gap: 14,
		marginTop: 2,
	},
	metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
	metaText: {
		fontFamily: "Poppins_400Regular",
		fontSize: 10,
		color: "#000",
	},
	walkDate: {
		fontFamily: "Poppins_400Regular",
		fontSize: 11,
		color: "#000",
	},
	walkText: {
		marginTop: 5,
		fontFamily: "Poppins_400Regular",
		fontSize: 9,
		lineHeight: 13,
		color: "#000",
	},
	privacyLinkWrap: {
		alignSelf: "center",
		marginTop: 22,
	},
	privacyLink: {
		fontFamily: "Poppins_400Regular",
		fontSize: 12,
		color: "#000",
		textAlign: "center",
		textDecorationLine: "underline",
	},
});
