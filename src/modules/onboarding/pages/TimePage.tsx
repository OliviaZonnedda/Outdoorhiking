import { setActiveTrack, useActiveTrack } from "@/modules/tracks/activeTrack";
import { TRACK_COLUMNS, type Track } from "@/modules/tracks/types";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { supabase } from "../../../../supabase";
import ChoiceOption from "../components/ChoiceOption";
import LineTime from "../../dashboard/components/icons/lineIcons/onboardingderdepagina_lijn.svg";
import { PrimaryButton } from "../components/OnboardingUI";
import StepScreen from "../components/StepScreen";

const DISTANCE_LABELS: Record<Track["distance"], string> = {
	short: "Kort",
	medium: "Gemiddeld",
	long: "Lang",
};

export default function TimePage() {
	const selectedTrack = useActiveTrack();
	const [tracks, setTracks] = useState<Track[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");

	// The 3 newest walks from the database.
	useEffect(() => {
		let cancelled = false;

		supabase
			.from("tracks")
			.select(TRACK_COLUMNS)
			.order("created_at", { ascending: false })
			.limit(3)
			.then(({ data, error: loadError }) => {
				if (cancelled) return;
				if (loadError || !data) {
					setError(loadError?.message ?? "Kon de wandelingen niet laden.");
				} else {
					setTracks(data as Track[]);
				}
				setLoading(false);
			});

		return () => {
			cancelled = true;
		};
	}, []);

	const next = () => {
		if (!selectedTrack) return;
		router.push("/onboarding/result");
	};

	return (
		<StepScreen
			step={3}
			line={LineTime}
			lineTop={0.363}
			lineWidth={402 / 393}
			lineAspect={425 / 402}
			onBack={() => router.back()}
		>
			<Text style={styles.title}>{"Kies je\nwandeling"}</Text>

			{loading && <ActivityIndicator style={styles.loading} />}
			{!loading && error !== "" && <Text style={styles.error}>{error}</Text>}
			{!loading && error === "" && tracks.length === 0 && (
				<Text style={styles.error}>Nog geen wandelingen gevonden.</Text>
			)}

			<View style={styles.options}>
				{tracks.map((track) => (
					<ChoiceOption
						key={track.id}
						pill
						title={track.name}
						text={track.description ?? ""}
						meta={{
							minutes: `± ${track.duration_min} min.`,
							distance: DISTANCE_LABELS[track.distance],
						}}
						selected={selectedTrack?.id === track.id}
						onPress={() => setActiveTrack(track)}
					/>
				))}
			</View>

			<View style={styles.spacer} />
			<PrimaryButton label="Volgende" onPress={next} disabled={!selectedTrack} />
		</StepScreen>
	);
}

const styles = StyleSheet.create({
	title: {
		fontFamily: "Poppins_400Regular",
		fontSize: 42,
		lineHeight: 50,
		color: "#000",
	},
	loading: { marginTop: 32 },
	error: {
		marginTop: 24,
		fontFamily: "Poppins_400Regular",
		fontSize: 14,
		color: "#b00020",
	},
	options: { marginTop: 52, gap: 12 },
	spacer: { flex: 1 },
});
