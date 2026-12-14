import { useSyncExternalStore } from "react";
import type { Track } from "./types";

let activeTrack: Track | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

function getSnapshot() {
	return activeTrack;
}

// The selected track, or null when the hiker chose to walk without one. */;
export function useActiveTrack(): Track | null {
	return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function setActiveTrack(track: Track | null) {
	if (track === activeTrack) return;
	activeTrack = track;
	listeners.forEach((listener) => listener());
}
