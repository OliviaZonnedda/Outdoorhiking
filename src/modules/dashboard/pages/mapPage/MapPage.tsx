import {
	Camera,
	GeoJSONSource,
	Layer,
	Map as MapView,
	Marker,
} from "@maplibre/maplibre-react-native";
import { useEffect, useMemo, useState } from "react";
import {
	ActivityIndicator,
	Pressable,
	StyleSheet,
	Text,
	View,
} from "react-native";
import SoundworkSheet from "@/modules/soundWorks/SoundworkSheet";
import {
	openSoundwork,
	useSoundworkSheet,
} from "@/modules/soundWorks/activeSoundwork";
import type { SoundworkMapItem } from "@/modules/soundWorks/types";
import { useProximitySoundwork } from "@/modules/soundWorks/useProximitySoundwork";
import { useActiveTrack } from "@/modules/tracks/activeTrack";
import { supabase } from "../../../../../supabase";
import type { MapStyle } from "./mapStyle";
import { loadMapStyle } from "./mapStyle";

/** Everything the map + proximity sheet need from the soundworks table. */
const SOUNDWORK_COLUMNS =
	"id, sound_number, title, artist, description, audio_url, image_url, duration_s, lat, lng, radius_m";

/** The route line joining the selected track's soundworks. */
const TRACK_LINE_ID = "active-track";
const TRACK_LINE_LAYER_ID = "active-track-line";
const TRACK_LINE_WIDTH = 6;
const NO_TRACK_SOUNDWORKS: string[] = [];

/** How much the line may bend, so it reads as a walked trail, not a ruler. */
const CURVE_STEP_M = 6;
const CURVE_WANDER_M = 9;
const METERS_PER_DEG_LAT = 110_540;
const METERS_PER_DEG_LNG_AT_EQUATOR = 111_320;

type LngLat = [number, number];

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

export default function MapPage() {
	const [soundworks, setSoundworks] = useState<SoundworkMapItem[]>([]);
	const [trackLinks, setTrackLinks] = useState<{
		trackId: string;
		ids: string[];
	} | null>(null);
	const [mapStyle, setMapStyle] = useState<MapStyle | null>(null);
	const [error, setError] = useState("");

	const {
		inRange,
		status,
		error: locationError,
	} = useProximitySoundwork(soundworks);
	const sheet = useSoundworkSheet();
	const activeId = sheet.active?.id ?? inRange?.id ?? null;
	const track = useActiveTrack();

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

	if (!mapStyle) return <ActivityIndicator style={styles.container} />;

	const banner =
		status === "denied" || status === "error" ? locationError : error;

	return (
		<View style={styles.container}>
			<MapView
				style={styles.map}
				mapStyle={mapStyle}
				attributionPosition={{ bottom: -20, right: 8 }}
				logoPosition={{ bottom: -20, left: 8 }}
			>
				<Camera
					initialViewState={{
						center: [4.405312969674075, 51.18288775122403],
						zoom: 14,
					}}
				/>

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

				{soundworks.map((sw) => {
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
								accessibilityLabel={`Open soundwork ${sw.sound_number}: ${sw.title}`}
								style={({ pressed }) => [
									styles.pin,
									isActive && styles.pinActive,
									pressed && styles.pinPressed,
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
	pinActive: {
		backgroundColor: "#111111",
		transform: [{ scale: 1.15 }],
	},
	pinPressed: { opacity: 0.75 },
	pinText: { color: "white", fontWeight: "600" },
	pinTextActive: { color: "#E8FB6A" },
	hint: {
		position: "absolute",
		top: 60,
		alignSelf: "center",
		maxWidth: "90%",
		paddingVertical: 8,
		paddingHorizontal: 14,
		borderRadius: 10,
		backgroundColor: "white",
		color: "#111111",
		boxShadow: "0px 2px 6px rgba(0, 0, 0, 0.18)",
	},
});
