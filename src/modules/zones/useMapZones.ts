import { useEffect, useState } from "react";
import { supabase } from "../../../supabase";
import type { SoundworkMapItem } from "../soundWorks/types";
import type { MapOverlay, SoundworkZone } from "./types";

const NO_ZONES: SoundworkZone[] = [];

/**
 * Loads the zone fields of every soundwork once. Kept apart from the soundworks
 * query on purpose: if the zones migration hasn't been run yet, the map still
 * works and simply shows no zones.
 */
export function useSoundworkZones(): SoundworkZone[] {
	const [zones, setZones] = useState<SoundworkZone[]>(NO_ZONES);

	useEffect(() => {
		let cancelled = false;
		supabase
			.from("soundworks")
			.select("id, area, color, priority")
			.then(({ data, error }) => {
				if (cancelled) return;
				if (error) {
					console.warn("[zones] not loaded:", error.message);
					return;
				}
				setZones(data as SoundworkZone[]);
			});
		return () => {
			cancelled = true;
		};
	}, []);

	return zones;
}

/** Loads the active client map image once, or null when there is none. */
export function useMapOverlay(): MapOverlay | null {
	const [overlay, setOverlay] = useState<MapOverlay | null>(null);

	useEffect(() => {
		let cancelled = false;
		supabase
			.from("map_overlays")
			.select("id, image_url, coordinates, opacity")
			.eq("is_active", true)
			.maybeSingle()
			.then(({ data, error }) => {
				if (cancelled) return;
				if (error) {
					console.warn("[zones] map image not loaded:", error.message);
					return;
				}
				setOverlay(data as MapOverlay | null);
			});
		return () => {
			cancelled = true;
		};
	}, []);

	return overlay;
}

/**
 * The soundworks with their priority filled in, for the proximity player.
 * Returns the same array when there are no zones, so nothing re-renders.
 */
export function withPriority(
	soundworks: SoundworkMapItem[],
	zones: SoundworkZone[],
): SoundworkMapItem[] {
	if (zones.length === 0) return soundworks;
	const priority = new Map(zones.map((z) => [z.id, z.priority]));
	return soundworks.map((sw) => ({ ...sw, priority: priority.get(sw.id) }));
}
