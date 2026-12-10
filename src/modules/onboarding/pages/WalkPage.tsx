import {
	loadMapStyle,
	type MapStyle,
} from "@/modules/dashboard/pages/mapPage/mapStyle";

import SoundworkSheet from "@/modules/soundWorks/SoundworkSheet";
import {
	openSoundwork,
	resetActiveSoundwork,
	useSoundworkSheet,
} from "@/modules/soundWorks/activeSoundwork";
import type { SoundworkMapItem } from "@/modules/soundWorks/types";
import {
	distanceInMeters,
	useProximitySoundwork,
} from "@/modules/soundWorks/useProximitySoundwork";
import { setActiveTrack, useActiveTrack } from "@/modules/tracks/activeTrack";
import {
	addSessionDistance,
	dismissFinishedSession,
	endTrackSession,
	ensureTrackSession,
	finishSessionIfComplete,
	markSoundworkSeen,
	retrySaveSession,
	setSessionTrackSoundworks,
	useTrackSession,
} from "@/modules/tracks/trackSession";
import {
	Camera,
	type CameraRef,
	GeoJSONSource,
	Layer,
	Map as MapView,
	Marker,
} from "@maplibre/maplibre-react-native";
import { router } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
	ActivityIndicator,
	BackHandler,
	Pressable,
	StyleSheet,
	Text,
	View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { supabase } from "../../../../supabase";
import { YELLOW } from "../components/OnboardingUI";
import { buildTrackPath, type LngLat } from "../trackPath";

const SOUNDWORK_COLUMNS =
	"id, sound_number, title, artist, description, audio_url, image_url, duration_s, lat, lng, radius_m";

const NO_SOUNDWORKS: SoundworkMapItem[] = [];
const LINE_ID = "onboarding-track";
const LOCATE_ZOOM = 16;
const LOCATE_BUTTON_SIZE = 56;

export default function WalkPage() {
	const insets = useSafeAreaInsets();
	const track = useActiveTrack();
	const session = useTrackSession();
	const sheet = useSoundworkSheet();
	const cameraRef = useRef<CameraRef>(null);

	const [mapStyle, setMapStyle] = useState<MapStyle | null>(null);
	const [route, setRoute] = useState<{
		trackId: string;
		items: SoundworkMapItem[];
	} | null>(null);
	const [error, setError] = useState("");
	const [following, setFollowing] = useState(false);
	const [mapBearing, setMapBearing] = useState(0);

	const running = session?.status === "running";
	const finished = session?.status === "finished";
	const listening = !session || running;

	const routeItems =
		track && route?.trackId === track.id ? route.items : NO_SOUNDWORKS;
	const routeIds = useMemo(() => routeItems.map((sw) => sw.id), [routeItems]);

	const {
		inRange,
		status,
		error: locationError,
		position,
	} = useProximitySoundwork(listening ? routeItems : NO_SOUNDWORKS);
	const activeId = sheet.active?.id ?? inRange?.id ?? null;

	// No going back into the questions during the walk.
	useEffect(() => {
		const subscription = BackHandler.addEventListener(
			"hardwareBackPress",
			() => true,
		);
		return () => subscription.remove();
	}, []);

	useEffect(() => {
		loadMapStyle().then(setMapStyle);
	}, []);

	// The soundworks of the chosen route, in walking order.
	useEffect(() => {
		if (!track) return;

		let cancelled = false;

		(async () => {
			const links = await supabase
				.from("track_soundworks")
				.select("soundwork_id, position")
				.eq("track_id", track.id)
				.order("position");
			if (cancelled) return;

			if (links.error || !links.data || links.data.length === 0) {
				setError(
					links.error?.message ?? "Deze route heeft nog geen kunstwerken.",
				);
				return;
			}

			const ids = (links.data as { soundwork_id: string }[]).map(
				(row) => row.soundwork_id,
			);

			const soundworks = await supabase
				.from("soundworks")
				.select(SOUNDWORK_COLUMNS)
				.in("id", ids);
			if (cancelled) return;

			if (soundworks.error || !soundworks.data) {
				setError(soundworks.error?.message ?? "Kon de route niet laden.");
				return;
			}

			const byId = new Map(
				(soundworks.data as SoundworkMapItem[]).map((sw) => [sw.id, sw]),
			);
			setRoute({
				trackId: track.id,
				items: ids
					.map((id) => byId.get(id))
					.filter((sw): sw is SoundworkMapItem => sw !== undefined),
			});
		})();

		return () => {
			cancelled = true;
		};
	}, [track]);

	useEffect(() => {
		if (!track) return;
		ensureTrackSession(track);
	}, [track]);

	useEffect(() => {
		if (!track || routeIds.length === 0) return;
		setSessionTrackSoundworks(track.id, routeIds);
	}, [track, routeIds]);

	// Opening a soundwork counts as having heard it.
	useEffect(() => {
		if (!sheet.active) return;

		markSoundworkSeen({
			id: sheet.active.id,
			number: sheet.active.sound_number,
			title: sheet.active.title,
		});
	}, [sheet.active]);

	// Once the card closes again, a fully heard track is done.
	useEffect(() => {
		if (sheet.active) return;
		finishSessionIfComplete();
	}, [sheet.active, session?.status]);

	const lastPosition = useRef(position);

	useEffect(() => {
		const previous = lastPosition.current;
		lastPosition.current = position;

		if (!position || !previous) return;
		addSessionDistance(distanceInMeters(previous, position));
	}, [position]);

	const trackLine = useMemo<GeoJSON.Feature<GeoJSON.LineString> | null>(() => {
		if (routeItems.length < 2) return null;

		const stops = routeItems.map((sw) => [sw.lng, sw.lat] as LngLat);

		return {
			type: "Feature",
			properties: {},
			geometry: { type: "LineString", coordinates: buildTrackPath(stops) },
		};
	}, [routeItems]);

	const leave = (to: "/" | "/profile") => {
		resetActiveSoundwork();
		dismissFinishedSession();
		setActiveTrack(null);
		router.replace(to);
	};

	const stopWalk = () => {
		resetActiveSoundwork();
		endTrackSession();
		leave("/");
	};

	const locateMe = () => {
		if (status !== "ready") return;

		setFollowing(true);

		if (position) {
			cameraRef.current?.easeTo({
				center: [position.lng, position.lat],
				zoom: LOCATE_ZOOM,
				duration: 600,
			});
		}
	};

	if (!mapStyle || !track) {
		return <ActivityIndicator style={styles.container} />;
	}

	const total = session?.trackSoundworkIds.length ?? 0;
	const seen = session
		? session.seen.filter((item) => session.trackSoundworkIds.includes(item.id))
				.length
		: 0;
	const banner =
		status === "denied" || status === "error" ? locationError : error;

	return (
		<View style={styles.container}>
			<MapView
				style={styles.map}
				mapStyle={mapStyle}
				onRegionDidChange={(event) =>
					setMapBearing(Math.round(event.nativeEvent.bearing))
				}
				attributionPosition={{ bottom: -20, right: 8 }}
				logoPosition={{ bottom: -20, left: 8 }}
			>
				<Camera
					ref={cameraRef}
					initialViewState={{
						center: [4.405312969674075, 51.18288775122403],
						zoom: 14,
					}}
					trackUserLocation={following ? "default" : undefined}
					onTrackUserLocationChange={(event) => {
						if (!event.nativeEvent.trackUserLocation) setFollowing(false);
					}}
				/>

				{trackLine && (
					<GeoJSONSource id={LINE_ID} data={trackLine}>
						<Layer
							id={`${LINE_ID}-line`}
							type="line"
							source={LINE_ID}
							layout={{ "line-cap": "round", "line-join": "round" }}
							paint={{ "line-color": "#000000", "line-width": 6 }}
						/>
					</GeoJSONSource>
				)}

				{routeItems.map((sw) => {
					const isActive = sw.id === activeId;

					return (
						<Marker
							key={sw.id}
							lngLat={[sw.lng, sw.lat]}
							onPress={() => openSoundwork(sw)}
						>
							<Pressable
								onPress={() => openSoundwork(sw)}
								hitSlop={8}
								accessibilityRole="button"
								accessibilityLabel={`Open kunstwerk ${sw.sound_number}: ${sw.title}`}
								style={({ pressed }) => [
									styles.pin,
									isActive && styles.pinActive,
									pressed && styles.pressed,
								]}
							>
								<Text
									style={[styles.pinText, isActive && styles.pinTextActive]}
								>
									{sw.sound_number}
								</Text>
							</Pressable>
						</Marker>
					);
				})}
			</MapView>

			{banner !== "" && (
				<Text style={styles.hint} pointerEvents="none">
					{banner}
				</Text>
			)}

			<View
				style={[styles.topBar, { top: insets.top + 10 }]}
				pointerEvents="box-none"
			>
				<View style={styles.topCard}>
					<Text style={styles.topTitle} numberOfLines={1}>
						{track.name}
					</Text>
					<Text style={styles.topMeta} numberOfLines={1}>
						{total > 0 ? `Kunstwerk ${seen} / ${total}` : "Onderweg"}
					</Text>
				</View>

				<Pressable
					style={({ pressed }) => [
						styles.stopButton,
						pressed && styles.pressed,
					]}
					onPress={stopWalk}
					hitSlop={8}
					accessibilityRole="button"
					accessibilityLabel="Stop de wandeling"
				>
					<Text style={styles.stopText}>Stoppen</Text>
				</Pressable>
			</View>

			{!finished && (
				<Pressable
					style={({ pressed }) => [
						styles.locateButton,
						{ bottom: insets.bottom + 24 },
						status !== "ready" && styles.locateDisabled,
						pressed && styles.pressed,
					]}
					onPress={locateMe}
					hitSlop={8}
					accessibilityRole="button"
					accessibilityLabel="Toon mijn locatie"
				></Pressable>
			)}

			<SoundworkSheet
				active={sheet.active}
				displayed={sheet.displayed}
				distanceM={sheet.distanceM}
			/>

			{finished && (
				<View style={styles.finish}>
					<Text style={styles.finishTitle}>
						Je hebt je eerste wandeling afgerond!
					</Text>

					{session?.saveStatus === "pending" && (
						<Text style={styles.finishNote}>Opslaan…</Text>
					)}
					{session?.saveStatus === "saved" && (
						<Text style={styles.finishNote}>Opgeslagen</Text>
					)}
					{session?.saveStatus === "failed" && (
						<Pressable onPress={retrySaveSession} hitSlop={8}>
							<Text style={styles.finishError}>
								Kon niet opslaan. Tik om opnieuw te proberen.
							</Text>
						</Pressable>
					)}

					<Pressable
						style={({ pressed }) => [
							styles.finishButton,
							pressed && styles.pressed,
						]}
						onPress={() => leave("/profile")}
						accessibilityRole="button"
						accessibilityLabel="Wandeling bekijken"
					>
						<Text style={styles.finishButtonText}>Wandeling bekijken</Text>
					</Pressable>
				</View>
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	container: { flex: 1 },
	map: { flex: 1 },
	pressed: { opacity: 0.75 },
	pin: {
		minWidth: 32,
		height: 32,
		paddingHorizontal: 6,
		borderRadius: 16,
		backgroundColor: "#df4e4e",
		borderWidth: 2,
		borderColor: "white",
		alignItems: "center",
		justifyContent: "center",
	},
	pinActive: { backgroundColor: "#111111", transform: [{ scale: 1.15 }] },
	pinText: { color: "white", fontWeight: "600" },
	pinTextActive: { color: "#E8FB6A" },
	hint: {
		position: "absolute",
		top: 96,
		alignSelf: "center",
		maxWidth: "90%",
		paddingVertical: 8,
		paddingHorizontal: 14,
		borderRadius: 10,
		backgroundColor: "white",
		color: "#111111",
		boxShadow: "0px 2px 6px rgba(0, 0, 0, 0.18)",
	},
	topBar: {
		position: "absolute",
		left: 20,
		right: 20,
		flexDirection: "row",
		alignItems: "center",
		gap: 10,
	},
	topCard: {
		flex: 1,
		paddingVertical: 12,
		paddingHorizontal: 18,
		borderRadius: 26,
		borderWidth: 1,
		borderColor: "#777",
		backgroundColor: "#fff",
		boxShadow: "0px 2px 6px rgba(0, 0, 0, 0.18)",
	},
	topTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 16, color: "#000" },
	topMeta: { fontFamily: "Poppins_400Regular", fontSize: 13, color: "#444" },
	stopButton: {
		height: 46,
		paddingHorizontal: 18,
		borderRadius: 23,
		backgroundColor: "#000",
		alignItems: "center",
		justifyContent: "center",
	},
	stopText: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: "#fff" },
	locateButton: { position: "absolute", right: 20 },
	locateDisabled: { opacity: 0.5 },
	finish: {
		...StyleSheet.absoluteFill,
		backgroundColor: YELLOW,
		alignItems: "center",
		justifyContent: "center",
		paddingHorizontal: 28,
	},
	finishTitle: {
		fontFamily: "Poppins_700Bold_Italic",
		fontSize: 30,
		lineHeight: 42,
		textAlign: "center",
		color: "#000",
	},
	finishNote: {
		marginTop: 16,
		fontFamily: "Poppins_400Regular",
		fontSize: 13,
		color: "#444",
	},
	finishError: {
		marginTop: 16,
		fontFamily: "Poppins_400Regular",
		fontSize: 13,
		color: "#b00020",
		textDecorationLine: "underline",
	},
	finishButton: {
		marginTop: 36,
		alignSelf: "stretch",
		height: 56,
		borderRadius: 28,
		backgroundColor: "#000",
		alignItems: "center",
		justifyContent: "center",
	},
	finishButtonText: {
		fontFamily: "Poppins_600SemiBold",
		fontSize: 16,
		color: "#fff",
	},
});
