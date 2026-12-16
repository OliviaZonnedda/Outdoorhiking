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
import ZoneLayers from "@/modules/zones/ZoneLayers";
import {
	useMapOverlay,
	useSoundworkZones,
	withPriority,
} from "@/modules/zones/useMapZones";
import {
	addSessionDistance,
	dismissFinishedSession,
	endTrackSession,
	ensureTrackSession,
	finishSessionIfComplete,
	markSoundworkSeen,
	pauseTrackSession,
	resumeTrackSession,
	retrySaveSession,
	setSessionTrackSoundworks,
	useSessionElapsedMs,
	useTrackSession,
} from "@/modules/tracks/trackSession";
import {
	Camera,
	type CameraRef,
	GeoJSONSource,
	Layer,
	Map as MapView,
	type MapRef,
	Marker,
	UserLocation,
} from "@maplibre/maplibre-react-native";
import { router } from "expo-router";
import {
	memo,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import {
	ActivityIndicator,
	Linking,
	Pressable,
	StyleSheet,
	Text,
	useWindowDimensions,
	View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { supabase } from "../../../../../supabase";
import PinIcon from "../../components/icons/mapIcons/PinIcon";
import RelocateIcon from "../../components/icons/mapIcons/RelocateIcon";
import EdgeBubble from "./EdgeBubble";
import MapDesignLayers from "./MapDesignLayers";
import MapLandmarks from "./MapLandmarks";
import type { MapStyle } from "./mapStyle";
import { loadMapStyle } from "./mapStyle";
import {
	EDGE_MARGIN,
	type LngLat,
	type MapRegion,
	usePinLayout,
} from "./pinLayout";

/** Everything the map + proximity sheet need from the soundworks table. */
const SOUNDWORK_COLUMNS =
	"id, sound_number, title, artist, description, audio_url, image_url, duration_s, lat, lng, radius_m";

/** The route line joining the selected track's soundworks. */
const TRACK_LINE_ID = "active-track";
const TRACK_LINE_LAYER_ID = "active-track-line";
const TRACK_LINE_WIDTH = 6;
const NO_TRACK_SOUNDWORKS: string[] = [];
const NO_SOUNDWORKS: SoundworkMapItem[] = [];

/** The base layers the hiker walks on, for the road highlight. */
const ROAD_LAYERS = ["paths", "roads"];
/** Pixels around the hiker to look for that road. */
const ROAD_QUERY_PAD_PX = 8;
const EMPTY_ROAD: GeoJSON.FeatureCollection = {
	type: "FeatureCollection",
	features: [],
};

/** Where the map opens, unchanged from before: all soundworks in view. */
const INITIAL_CENTER: LngLat = [4.405312969674075, 51.18288775122403];
const INITIAL_ZOOM = 16;

/** Roughly the floating navbar's height, so the controls clear it. */
const NAVBAR_CLEARANCE = 52 + 16;

/** Height of the stop/resume bar, so the locate button can sit above it. */
const BOTTOM_BAR_HEIGHT = 76;
const BOTTOM_BAR_GAP = 12;

/** Close enough to read the trail underfoot, wide enough to see the next pins. */
const LOCATE_ZOOM = 16;

/** The locate button's own size. */
const LOCATE_BUTTON_SIZE = 56;

/** How much the line may bend, so it reads as a walked trail, not a ruler. */
const CURVE_STEP_M = 6;
const CURVE_WANDER_M = 9;
const METERS_PER_DEG_LAT = 110_540;
const METERS_PER_DEG_LNG_AT_EQUATOR = 111_320;

/** Catmull-Rom point between `p1` and `p2`, with `p0`/`p3` setting the tangents. */
function splinePoint(
	p0: LngLat,
	p1: LngLat,
	p2: LngLat,
	p3: LngLat,
	t: number,
): LngLat {
	const t2 = t * t;
	const t3 = t2 * t;
	const axis = (index: 0 | 1): number =>
		0.5 *
		(2 * p1[index] +
			(-p0[index] + p2[index]) * t +
			(2 * p0[index] - 5 * p1[index] + 4 * p2[index] - p3[index]) * t2 +
			(-p0[index] + 3 * p1[index] - 3 * p2[index] + p3[index]) * t3);

	return [axis(0), axis(1)];
}

/**
 * A smooth path through the soundworks: a Catmull-Rom spline so the line curves
 * instead of cornering at every pin, plus a gentle sideways wander so it looks
 * walked rather than drawn. Both fade out at the ends of each segment, so the
 * line still passes exactly through every soundwork.
 */
function buildTrackPath(points: LngLat[]): LngLat[] {
	if (points.length < 2) return points;

	const metersPerLng =
		METERS_PER_DEG_LNG_AT_EQUATOR *
		Math.max(Math.cos((points[0][1] * Math.PI) / 180), 0.01);

	const path: LngLat[] = [];

	for (let i = 0; i < points.length - 1; i += 1) {
		const start = points[i];
		const end = points[i + 1];
		const before = points[i - 1] ?? start;
		const after = points[i + 2] ?? end;

		const dx = (end[0] - start[0]) * metersPerLng;
		const dy = (end[1] - start[1]) * METERS_PER_DEG_LAT;
		const length = Math.hypot(dx, dy);
		const steps = Math.max(4, Math.min(80, Math.round(length / CURVE_STEP_M)));

		// Alternate the bow left and right, and keep it small on short hops.
		const wander =
			Math.min(CURVE_WANDER_M, length * 0.12) * (i % 2 === 0 ? 1 : -1);
		const normalLng = length === 0 ? 0 : -dy / length;
		const normalLat = length === 0 ? 0 : dx / length;

		for (let step = 0; step < steps; step += 1) {
			const t = step / steps;
			const [lng, lat] = splinePoint(before, start, end, after, t);
			const bend = wander * Math.sin(Math.PI * t);

			path.push([
				lng + (normalLng * bend) / metersPerLng,
				lat + (normalLat * bend) / METERS_PER_DEG_LAT,
			]);
		}
	}

	path.push(points[points.length - 1]);
	return path;
}

/** "12:04", or "1 u 12 min" for long walks. */
function formatElapsed(ms: number): string {
	const totalSeconds = Math.max(0, Math.floor(ms / 1000));
	const minutes = Math.floor(totalSeconds / 60);
	const seconds = totalSeconds % 60;

	if (minutes >= 60) return `${Math.floor(minutes / 60)} u ${minutes % 60} min`;
	return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function formatDistance(meters: number): string {
	if (meters >= 1000) return `${(meters / 1000).toFixed(1)} km`;
	return `${Math.round(meters)} m`;
}

/**
 * One pin. Memoised, so a camera move only redraws the pins whose state
 * changed instead of every marker on the map.
 */
const SoundworkPin = memo(function SoundworkPin({
	sw,
	isActive,
}: {
	sw: SoundworkMapItem;
	isActive: boolean;
}) {
	return (
		<Marker
			lngLat={[sw.lng, sw.lat]}
			anchor="bottom"
			onPress={() => openSoundwork(sw)}
		>
			<Pressable
				onPress={() => openSoundwork(sw)}
				hitSlop={8}
				accessibilityRole="button"
				accessibilityLabel={`Open geluidswerk ${sw.sound_number}: ${sw.title}`}
				style={({ pressed }) => [styles.pinWrap, pressed && styles.pinPressed]}
			>
				<PinIcon number={sw.sound_number} active={isActive} />
			</Pressable>
		</Marker>
	);
});

/**
 * The screen remounts its content when location access is retried: the
 * proximity hook asks for permission while it mounts, so asking it again means
 * giving it a fresh mount.
 */
export default function MapPage() {
	const [locationAttempt, setLocationAttempt] = useState(0);

	return (
		<MapScreen
			key={locationAttempt}
			onRetryLocation={() => setLocationAttempt((attempt) => attempt + 1)}
		/>
	);
}

function MapScreen({ onRetryLocation }: { onRetryLocation: () => void }) {
	const insets = useSafeAreaInsets();
	const [soundworks, setSoundworks] = useState<SoundworkMapItem[]>([]);
	const [trackLinks, setTrackLinks] = useState<{
		trackId: string;
		ids: string[];
	} | null>(null);
	const [mapStyle, setMapStyle] = useState<MapStyle | null>(null);
	const [error, setError] = useState("");
	const [following, setFollowing] = useState(false);
	const [userRoad, setUserRoad] =
		useState<GeoJSON.FeatureCollection>(EMPTY_ROAD);
	const cameraRef = useRef<CameraRef>(null);
	const mapRef = useRef<MapRef>(null);
	const roadRequest = useRef(0);

	// What the camera sees, and the real size of the map area.
	const window = useWindowDimensions();
	const [viewport, setViewport] = useState({
		width: window.width,
		height: window.height,
	});
	const [region, setRegion] = useState<MapRegion>({
		center: INITIAL_CENTER,
		zoom: INITIAL_ZOOM,
	});

	const session = useTrackSession();
	const elapsedMs = useSessionElapsedMs();
	const track = useActiveTrack();
	const running = session?.status === "running";
	const paused = session?.status === "paused";
	const finished = session?.status === "finished";

	// Zones and the client's map image (admin → Map page). Their priority
	// decides which soundwork plays where radii overlap.
	const zones = useSoundworkZones();
	const mapOverlay = useMapOverlay();
	const playable = useMemo(
		() => withPriority(soundworks, zones),
		[soundworks, zones],
	);

	// Paused (or finished) means the tour stands still: no radius playback.
	const listening = !session || running;

	const {
		inRange,
		status,
		error: locationError,
		position,
	} = useProximitySoundwork(listening ? playable : NO_SOUNDWORKS);
	const sheet = useSoundworkSheet();
	const activeId = sheet.active?.id ?? inRange?.id ?? null;

	useEffect(() => {
		loadMapStyle().then(setMapStyle);
	}, []);

	useEffect(() => {
		supabase
			.from("soundworks")
			.select(SOUNDWORK_COLUMNS)
			.order("sound_number")
			.then(({ data, error }) => {
				if (error) setError(error.message);
				else setSoundworks(data as SoundworkMapItem[]);
			});
	}, []);

	// Which soundworks belong to the selected track, in walking order. The track
	// id is stored with the ids so switching tracks can't draw a stale line.
	useEffect(() => {
		if (!track) return;

		let cancelled = false;

		supabase
			.from("track_soundworks")
			.select("soundwork_id, position")
			.eq("track_id", track.id)
			.order("position")
			.then(({ data }) => {
				if (cancelled || !data) return;
				setTrackLinks({
					trackId: track.id,
					ids: (data as { soundwork_id: string }[]).map(
						(row) => row.soundwork_id,
					),
				});
			});

		return () => {
			cancelled = true;
		};
	}, [track]);

	const trackSoundworkIds =
		track && trackLinks?.trackId === track.id
			? trackLinks.ids
			: NO_TRACK_SOUNDWORKS;

	// Arriving on the map with a picked track starts (or keeps) its walk.
	useEffect(() => {
		if (!track) return;
		ensureTrackSession(track);
	}, [track]);

	useEffect(() => {
		if (!track) return;
		setSessionTrackSoundworks(track.id, trackSoundworkIds);
	}, [track, trackSoundworkIds]);

	// The sheet opens when a soundwork is reached or tapped: that is what counts
	// as having heard it.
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

	// The road under the hiker turns black: ask the map which road lies at the
	// hiker's screen point, then draw every piece that has the same name.
	const highlightRoadUnder = useCallback(async (coords: LngLat) => {
		const map = mapRef.current;
		if (!map) return;

		const request = roadRequest.current + 1;
		roadRequest.current = request;

		try {
			const point = await map.project(coords);
			const pad = ROAD_QUERY_PAD_PX;
			const nearby = await map.queryRenderedFeatures(
				[
					[point[0] - pad, point[1] - pad],
					[point[0] + pad, point[1] + pad],
				],
				{ layers: ROAD_LAYERS },
			);
			if (request !== roadRequest.current) return;

			const isLine = (
				feature: GeoJSON.Feature,
			): feature is GeoJSON.Feature<
				GeoJSON.LineString | GeoJSON.MultiLineString
			> =>
				feature.geometry?.type === "LineString" ||
				feature.geometry?.type === "MultiLineString";

			const road = nearby.find(isLine);
			if (!road) {
				setUserRoad(EMPTY_ROAD);
				return;
			}

			// Vector tiles cut a road into pieces, so take all pieces with the same name.
			const { name, class: roadClass } = road.properties ?? {};
			let pieces: GeoJSON.Feature[] = [road];
			if (name) {
				const all = await map.queryRenderedFeatures({
					layers: ROAD_LAYERS,
				});
				if (request !== roadRequest.current) return;
				const matching = all.filter(
					(feature) =>
						isLine(feature) &&
						feature.properties?.name === name &&
						feature.properties?.class === roadClass,
				);
				if (matching.length > 0) pieces = matching;
			}

			setUserRoad({
				type: "FeatureCollection",
				features: pieces.map((feature) => ({
					type: "Feature",
					properties: {},
					geometry: feature.geometry,
				})),
			});
		} catch {
			// The map is not ready yet: keep the previous highlight.
		}
	}, []);

	useEffect(() => {
		if (!position) return;
		// The highlight updates state only after the map query resolves.
		// eslint-disable-next-line react-hooks/set-state-in-effect
		highlightRoadUnder([position.lng, position.lat]);
	}, [position, highlightRoadUnder]);

	const trackLine = useMemo<GeoJSON.Feature<GeoJSON.LineString> | null>(() => {
		const byId = new Map(soundworks.map((sw) => [sw.id, sw]));
		const stops = trackSoundworkIds
			.map((id) => byId.get(id))
			.filter((sw): sw is SoundworkMapItem => sw !== undefined)
			.map((sw) => [sw.lng, sw.lat] as LngLat);

		if (stops.length < 2) return null;

		const coordinates = buildTrackPath(stops);

		return {
			type: "Feature",
			properties: {},
			geometry: { type: "LineString", coordinates },
		};
	}, [soundworks, trackSoundworkIds]);

	// Pins in view, and bubbles for the soundworks out of view. The bubbles stay
	// clear of the bars that float over the map.
	const walking = !!session && !finished;
	const { pins, edges } = usePinLayout(soundworks, region, viewport, {
		top: insets.top + (walking ? 90 : EDGE_MARGIN),
		bottom:
			insets.bottom +
			NAVBAR_CLEARANCE +
			(walking ? BOTTOM_BAR_HEIGHT + BOTTOM_BAR_GAP : 0) +
			EDGE_MARGIN,
	});

	if (!mapStyle) return <ActivityIndicator style={styles.container} />;

	const locationDenied = status === "denied";

	// A denied permission gets the card below instead of a plain line of text,
	// so there is something to press.
	const banner = locationDenied
		? ""
		: status === "error"
			? locationError
			: error;

	const trackTotal = session?.trackSoundworkIds.length ?? 0;
	const trackSeen = session
		? session.seen.filter((item) => session.trackSoundworkIds.includes(item.id))
				.length
		: 0;

	// The camera does the following on its own, so this works before the very
	// first fix arrives too. A denied permission asks again instead.
	const locateMe = () => {
		if (locationDenied) {
			onRetryLocation();
			return;
		}

		setFollowing(true);
	};

	const endWalk = () => {
		resetActiveSoundwork();
		endTrackSession();
	};

	const closeSummary = () => {
		resetActiveSoundwork();
		dismissFinishedSession();
		setActiveTrack(null);
		router.replace("/map");
	};

	return (
		<View
			style={styles.container}
			onLayout={(event) => {
				const { width, height } = event.nativeEvent.layout;
				setViewport((current) =>
					current.width === width && current.height === height
						? current
						: { width, height },
				);
			}}
		>
			<MapView
				ref={mapRef}
				style={styles.map}
				mapStyle={mapStyle}
				onRegionDidChange={(event) => {
					// Remember the camera, for the pin rules.
					const { center, zoom, bearing } = event.nativeEvent;
					setRegion({ center: [center[0], center[1]], zoom, bearing });
					// Tiles may only be ready once the camera settles: check the road again.
					if (position) highlightRoadUnder([position.lng, position.lat]);
				}}
				attributionPosition={{ bottom: -20, right: 8 }}
				logoPosition={{ bottom: -20, left: 8 }}
			>
				<Camera
					ref={cameraRef}
					initialViewState={{
						center: INITIAL_CENTER,
						zoom: INITIAL_ZOOM,
					}}
					trackUserLocation={following ? "default" : undefined}
					zoom={following ? LOCATE_ZOOM : undefined}
					onTrackUserLocationChange={(event) => {
						// Panning or zooming the map stops the native follow; mirror that.
						if (!event.nativeEvent.trackUserLocation) setFollowing(false);
					}}
				/>

				{/* Client map image + coloured zones, under everything below. */}
				<ZoneLayers zones={zones} overlay={mapOverlay} />

				{/* Park ponds, forest trees and the road under the hiker. */}
				<MapDesignLayers userRoad={userRoad} />

				{/* The hiker's own position, turned towards where the phone points. */}
				<UserLocation animated accuracy heading />

				{trackLine && (
					<GeoJSONSource id={TRACK_LINE_ID} data={trackLine}>
						<Layer
							id={TRACK_LINE_LAYER_ID}
							type="line"
							source={TRACK_LINE_ID}
							layout={{ "line-cap": "round", "line-join": "round" }}
							paint={{
								"line-color": "#000000",
								"line-width": TRACK_LINE_WIDTH,
							}}
						/>
					</GeoJSONSource>
				)}

				{/* Landmarks of the park. */}
				<MapLandmarks zoom={region.zoom} />

				{/* Only the pins the layout keeps. */}
				{pins.map((sw) => (
					<SoundworkPin key={sw.id} sw={sw} isActive={sw.id === activeId} />
				))}
			</MapView>

			{/* Soundworks outside the screen, as a bubble on the edge. */}
			{edges.map(({ item, x, y, angle }) => (
				<EdgeBubble
					key={item.id}
					label={item.sound_number}
					x={x}
					y={y}
					angle={angle}
					active={item.id === activeId}
				/>
			))}

			{banner !== "" && (
				<Text style={styles.hint} pointerEvents="none">
					{banner}
				</Text>
			)}

			{/* Location is off: say so, and give a way back to it. */}
			{locationDenied && (
				<View
					style={[styles.locationCard, { top: insets.top + 10 }]}
					pointerEvents="box-none"
				>
					<Text style={styles.locationTitle}>Locatie staat uit</Text>
					<Text style={styles.locationText}>
						{locationError ||
							"Sta locatietoegang toe om je positie en de kunstwerken in de buurt te zien."}
					</Text>

					<View style={styles.locationActions}>
						<Pressable
							onPress={onRetryLocation}
							style={({ pressed }) => [
								styles.locationButton,
								pressed && styles.pinPressed,
							]}
							accessibilityRole="button"
							accessibilityLabel="Locatietoegang opnieuw vragen"
						>
							<Text style={styles.locationButtonText}>Probeer opnieuw</Text>
						</Pressable>

						<Pressable
							onPress={() => Linking.openSettings()}
							hitSlop={8}
							accessibilityRole="button"
							accessibilityLabel="Open instellingen"
						>
							<Text style={styles.locationLink}>Instellingen</Text>
						</Pressable>
					</View>
				</View>
			)}

			{/* Track header + end button, floating over the map. */}
			{session && !finished && (
				<View
					style={[styles.topBar, { top: insets.top + 10 }]}
					pointerEvents="box-none"
				>
					<View style={styles.topCard}>
						<Text style={styles.topTitle} numberOfLines={1}>
							{session.track.name}
						</Text>
						<Text style={styles.topMeta} numberOfLines={1}>
							{trackTotal > 0
								? `Kunstwerk ${trackSeen} / ${trackTotal}`
								: "Onderweg"}
							{paused ? " · gepauzeerd" : ""}
						</Text>
					</View>

					<Pressable
						style={({ pressed }) => [
							styles.endButton,
							pressed && styles.pinPressed,
						]}
						onPress={endWalk}
						hitSlop={8}
						accessibilityRole="button"
						accessibilityLabel="Beëindig track"
					>
						<Text style={styles.endButtonText}>Beëindig track</Text>
					</Pressable>
				</View>
			)}

			{/* Stop / resume while walking. */}
			{session && !finished && (
				<View
					style={[
						styles.bottomBar,
						{ paddingBottom: insets.bottom + NAVBAR_CLEARANCE },
					]}
					pointerEvents="box-none"
				>
					<View style={styles.statsPill}>
						<Text style={styles.statValue}>{formatElapsed(elapsedMs)}</Text>
						<Text style={styles.statValue}>
							{formatDistance(session.distanceM)}
						</Text>
					</View>

					<Pressable
						style={({ pressed }) => [
							styles.circleButton,
							pressed && styles.pinPressed,
						]}
						onPress={paused ? resumeTrackSession : pauseTrackSession}
						accessibilityRole="button"
						accessibilityLabel={
							paused ? "Hervat wandeling" : "Pauzeer wandeling"
						}
					>
						<Text style={styles.circleButtonText}>
							{paused ? "Start" : "Pauzeer"}
						</Text>
					</Pressable>
				</View>
			)}

			{/* Find and follow yourself, above the stop/resume bar. */}
			{!finished && (
				<Pressable
					style={({ pressed }) => [
						styles.locateButton,
						{
							bottom:
								insets.bottom +
								NAVBAR_CLEARANCE +
								(session ? BOTTOM_BAR_HEIGHT + BOTTOM_BAR_GAP : 0) +
								BOTTOM_BAR_GAP,
						},
						pressed && styles.pinPressed,
					]}
					onPress={locateMe}
					hitSlop={8}
					accessibilityRole="button"
					accessibilityLabel={
						following ? "Volg mijn locatie" : "Toon mijn locatie"
					}
				>
					<RelocateIcon size={LOCATE_BUTTON_SIZE} active={following} />
				</Pressable>
			)}

			{/* Summary once the walk is done. */}
			{session && finished && (
				<View
					style={[
						styles.summaryWrap,
						{ paddingBottom: insets.bottom + NAVBAR_CLEARANCE },
					]}
					pointerEvents="box-none"
				>
					<View style={styles.summaryCard}>
						<Text style={styles.summaryTitle}>Track afgerond</Text>
						<Text style={styles.summaryMeta}>
							{session.seen.length} soundworks · {formatElapsed(elapsedMs)} ·{" "}
							{formatDistance(session.distanceM)}
						</Text>

						{session.saveStatus === "pending" && (
							<Text style={styles.summaryNote}>Opslaan…</Text>
						)}
						{session.saveStatus === "saved" && (
							<Text style={styles.summaryNote}>Opgeslagen</Text>
						)}
						{session.saveStatus === "failed" && (
							<>
								<Text style={styles.summaryError}>
									Kon niet opslaan (geen verbinding?).
								</Text>
								<Pressable
									onPress={retrySaveSession}
									style={({ pressed }) => [
										styles.retryButton,
										pressed && styles.pinPressed,
									]}
									accessibilityRole="button"
								>
									<Text style={styles.retryText}>Opnieuw opslaan</Text>
								</Pressable>
							</>
						)}

						<Pressable
							onPress={closeSummary}
							style={({ pressed }) => [
								styles.summaryButton,
								pressed && styles.pinPressed,
							]}
							accessibilityRole="button"
						>
							<Text style={styles.summaryButtonText}>Klaar</Text>
						</Pressable>
					</View>
				</View>
			)}

			<SoundworkSheet
				active={sheet.active}
				displayed={sheet.displayed}
				distanceM={sheet.distanceM}
			/>
		</View>
	);
}

const styles = StyleSheet.create({
	container: { flex: 1 },
	map: { flex: 1 },
	pinWrap: { alignItems: "center" },
	pinPressed: { opacity: 0.75 },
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
	locationCard: {
		position: "absolute",
		left: 20,
		right: 20,
		padding: 18,
		borderRadius: 26,
		borderWidth: 1,
		borderColor: "#777",
		backgroundColor: "#fff",
		boxShadow: "0px 2px 6px rgba(0, 0, 0, 0.18)",
	},
	locationTitle: {
		fontFamily: "Poppins_600SemiBold",
		fontSize: 16,
		color: "#000",
	},
	locationText: {
		marginTop: 2,
		fontFamily: "Poppins_400Regular",
		fontSize: 13,
		color: "#444",
	},
	locationActions: {
		marginTop: 12,
		flexDirection: "row",
		alignItems: "center",
		gap: 16,
	},
	locationButton: {
		height: 40,
		paddingHorizontal: 18,
		borderRadius: 20,
		backgroundColor: "#000",
		alignItems: "center",
		justifyContent: "center",
	},
	locationButtonText: {
		fontFamily: "Poppins_600SemiBold",
		fontSize: 13,
		color: "#fff",
	},
	locationLink: {
		fontFamily: "Poppins_600SemiBold",
		fontSize: 13,
		color: "#000",
		textDecorationLine: "underline",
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
	topTitle: {
		fontFamily: "Poppins_600SemiBold",
		fontSize: 16,
		color: "#000",
	},
	topMeta: {
		fontFamily: "Poppins_400Regular",
		fontSize: 13,
		color: "#444",
	},
	endButton: {
		height: 46,
		paddingHorizontal: 18,
		borderRadius: 23,
		backgroundColor: "#000",
		alignItems: "center",
		justifyContent: "center",
		boxShadow: "0px 2px 6px rgba(0, 0, 0, 0.18)",
	},
	endButtonText: {
		fontFamily: "Poppins_600SemiBold",
		fontSize: 14,
		color: "#fff",
	},
	bottomBar: {
		position: "absolute",
		left: 20,
		right: 20,
		bottom: 0,
		flexDirection: "row",
		alignItems: "center",
		gap: 12,
	},
	statsPill: {
		flex: 1,
		height: 76,
		borderRadius: 38,
		borderWidth: 1.5,
		borderColor: "#000",
		backgroundColor: "#fff",
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-around",
	},
	statValue: {
		fontFamily: "Poppins_600SemiBold",
		fontSize: 17,
		color: "#000",
	},
	circleButton: {
		width: 76,
		height: 76,
		borderRadius: 38,
		backgroundColor: "#000",
		alignItems: "center",
		justifyContent: "center",
	},
	circleButtonText: {
		fontFamily: "Poppins_600SemiBold",
		fontSize: 17,
		color: "#fff",
	},
	locateButton: {
		position: "absolute",
		right: 20,
		width: LOCATE_BUTTON_SIZE,
		height: LOCATE_BUTTON_SIZE,
	},
	summaryWrap: {
		position: "absolute",
		left: 20,
		right: 20,
		bottom: 0,
	},
	summaryCard: {
		padding: 20,
		borderRadius: 30,
		borderWidth: 1.5,
		borderColor: "#000",
		backgroundColor: "#fff",
		boxShadow: "0px 2px 6px rgba(0, 0, 0, 0.18)",
	},
	summaryTitle: {
		fontFamily: "Poppins_700Bold_Italic",
		fontSize: 24,
		color: "#000",
	},
	summaryMeta: {
		fontFamily: "Poppins_400Regular",
		fontSize: 14,
		color: "#000",
		marginBottom: 6,
	},
	summaryNote: {
		fontFamily: "Poppins_400Regular",
		fontSize: 12,
		color: "#666",
	},
	summaryError: {
		fontFamily: "Poppins_400Regular",
		fontSize: 12,
		color: "#b00020",
	},
	retryButton: {
		marginTop: 4,
		alignSelf: "flex-start",
		paddingVertical: 4,
	},
	retryText: {
		fontFamily: "Poppins_600SemiBold",
		fontSize: 13,
		color: "#000",
		textDecorationLine: "underline",
	},
	summaryButton: {
		marginTop: 12,
		height: 48,
		borderRadius: 24,
		backgroundColor: "#000",
		alignItems: "center",
		justifyContent: "center",
	},
	summaryButtonText: {
		fontFamily: "Poppins_600SemiBold",
		fontSize: 16,
		color: "#fff",
	},
});
