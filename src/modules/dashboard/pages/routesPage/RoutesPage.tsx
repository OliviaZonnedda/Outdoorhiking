import { setActiveTrack } from "@/modules/tracks/activeTrack";
import { startTrackSession } from "@/modules/tracks/trackSession";
import type { Track, TrackCategory } from "@/modules/tracks/types";
import { TRACK_COLUMNS } from "@/modules/tracks/types";
import { Ionicons } from "@react-native-vector-icons/ionicons";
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
import Svg, { Path } from "react-native-svg";
import { supabase } from "../../../../../supabase";

type Filter = "all" | TrackCategory;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "Alle" },
  { value: "short", label: "Kort" },
  { value: "medium", label: "Gemiddeld" },
  { value: "long", label: "Lang" },
];

const CATEGORY_LABEL: Record<TrackCategory, string> = {
  short: "Kort",
  medium: "Gemiddeld",
  long: "Lang",
};

const DEFAULT_FILTER: Filter = "all";

/** Roughly the floating navbar's height, so the Start button clears it. */
const NAVBAR_CLEARANCE = 52 + 16;

export default function RoutesPage() {
  const insets = useSafeAreaInsets();
  const [tracks, setTracks] = useState<Track[]>([]);
  const [filter, setFilter] = useState<Filter>(DEFAULT_FILTER);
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

  const visible =
    filter === "all"
      ? tracks
      : tracks.filter((track) => track.distance === filter);
  const selectedTrack = tracks.find((track) => track.id === selectedId) ?? null;

  const toggleSelected = (id: string) => {
    setSelectedId((current) => (current === id ? null : id));
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      {/* Decorative trail line behind the content. */}
      <Svg
        style={styles.trail}
        width="100%"
        height="100%"
        viewBox="0 0 375 812"
        preserveAspectRatio="none"
        pointerEvents="none"
      >
        <Path
          d="M-10 290 C 60 275 95 285 120 305 C 150 330 140 370 110 380"
          stroke="#9a9a9a"
          strokeWidth={1.2}
          fill="none"
        />
        <Path
          d="M60 560 C 140 575 200 620 240 640 C 290 665 330 655 390 640"
          stroke="#9a9a9a"
          strokeWidth={1.2}
          fill="none"
        />
      </Svg>

      <View style={styles.titleWrap}>
        <Text style={styles.title}>Kies je wandeling</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filters}
      >
        {FILTERS.map((option) => {
          const isPicked = option.value === filter;

          return (
            <Pressable
              key={option.value}
              style={[styles.pill, isPicked && styles.pillActive]}
              onPress={() => setFilter(option.value)}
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
      </ScrollView>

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
                <View style={styles.cardBody}>
                  <Text style={styles.cardTitle}>{track.name}</Text>

                  <View style={styles.metaRow}>
                    <View style={styles.metaItem}>
                      <Ionicons name="time-outline" size={14} color="#000" />
                      <Text style={styles.metaText}>
                        ± {track.duration_min} min.
                      </Text>
                    </View>
                    <View style={styles.metaItem}>
                      <Ionicons
                        name="location-outline"
                        size={14}
                        color="#000"
                      />
                      <Text style={styles.metaText}>
                        {CATEGORY_LABEL[track.distance]}
                      </Text>
                    </View>
                  </View>

                  {track.description ? (
                    <Text style={styles.cardDescription} numberOfLines={2}>
                      {track.description}
                    </Text>
                  ) : null}
                </View>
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
  trail: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  pressed: { opacity: 0.75 },
  titleWrap: { paddingHorizontal: 24, paddingTop: 36, marginBottom: 22 },
  title: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 42,
    lineHeight: 48,
    color: "#000",
  },
  filterScroll: { flexGrow: 0, flexShrink: 0 },
  filters: {
    paddingHorizontal: 24,
    gap: 10,
    paddingBottom: 28,
    alignItems: "center",
  },
  pill: {
    minWidth: 96,
    paddingVertical: 9,
    paddingHorizontal: 20,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: "#000",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },
  pillActive: { backgroundColor: "#000", borderColor: "#000" },
  pillText: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 17,
    color: "#000",
  },
  pillTextActive: { color: "#fff" },
  loading: { flex: 1 },
  list: {
    paddingHorizontal: 24,
    paddingBottom: 16,
    gap: 16,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 44,
    borderWidth: 1.5,
    borderColor: "#000",
    paddingVertical: 18,
    paddingHorizontal: 24,
    backgroundColor: "#fff",
  },
  cardSelected: { backgroundColor: "#FFF36D", borderColor: "#FFF36D" },
  cardBody: { flex: 1, gap: 3 },
  cardTitle: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 20,
    color: "#000",
  },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: {
    fontFamily: "Poppins_400Regular",
    fontSize: 13,
    color: "#000",
  },
  cardDescription: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    lineHeight: 17,
    color: "#333",
    marginTop: 2,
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
  footer: { paddingHorizontal: 24, paddingTop: 8 },
  start: {
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  startReady: { backgroundColor: "#000" },
  startLocked: { backgroundColor: "#e6e6e6" },
  startText: { fontFamily: "Poppins_600SemiBold", fontSize: 20 },
  startTextReady: { color: "#fff" },
  startTextLocked: { color: "#9a9a9a" },
});
