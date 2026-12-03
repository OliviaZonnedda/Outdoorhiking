import { Camera, Map, Marker } from "@maplibre/maplibre-react-native";
import { useEffect, useState } from "react";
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
import { supabase } from "../../../../../supabase";
import type { MapStyle } from "./mapStyle";
import { loadMapStyle } from "./mapStyle";

/** Everything the map + proximity sheet need from the soundworks table. */
const SOUNDWORK_COLUMNS =
	"id, sound_number, title, artist, description, audio_url, image_url, duration_s, lat, lng, radius_m";

export default function MapPage() {
	const [soundworks, setSoundworks] = useState<SoundworkMapItem[]>([]);
	const [mapStyle, setMapStyle] = useState<MapStyle | null>(null);
	const [error, setError] = useState("");

	const {
		inRange,
		status,
		error: locationError,
	} = useProximitySoundwork(soundworks);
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

	if (!mapStyle) return <ActivityIndicator style={styles.container} />;

	const banner =
		status === "denied" || status === "error" ? locationError : error;

	return (
		<View style={styles.container}>
			<Map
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
			</Map>

			{banner !== "" && (
				<Text style={styles.hint} pointerEvents="none">
					{banner}
				</Text>
			)}

			<SoundworkSheet active={sheet.active} displayed={sheet.displayed} />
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
	pinTextActive: { color: "#fff87b" },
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
