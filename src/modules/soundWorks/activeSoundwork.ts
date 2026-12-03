import { useSyncExternalStore } from "react";
import type { SoundworkInRange, SoundworkMapItem } from "./types";

/**
 * Tiny app-wide store for the soundwork sheet.
 *
 * Why it exists: the map screen knows where the hiker is, but the sheet has to
 * render above the floating navbar (root layout), so the two can't share state
 * through props. The map reports what is in range; the root layout renders the
 * sheet for whatever is active.
 */

export type SoundworkSheetState = {
	/** Soundwork the hiker is standing in right now, or null when the sheet is closed. */
	active: SoundworkMapItem | null;
	/**
	 * Last soundwork put on the sheet. Outlives `active` so the card can slide
	 * out still showing its content instead of an empty panel.
	 */
	displayed: SoundworkMapItem | null;
	/** Soundwork the hiker closed by hand; silenced until they walk out of its radius. */
	dismissedId: string | null;
	/**
	 * True when the sheet was opened by tapping a pin rather than by walking in.
	 * GPS updates are ignored until it closes, so an out-of-range pin stays open.
	 */
	manual: boolean;
	/**
	 * Distance from the hiker to `active` in meters, refreshed on every GPS fix.
	 * Null when the hiker opened the card by hand, so there is no live distance.
	 */
	distanceM: number | null;
};

const EMPTY: SoundworkSheetState = {
	active: null,
	displayed: null,
	dismissedId: null,
	manual: false,
	distanceM: null,
};

let state: SoundworkSheetState = EMPTY;
const listeners = new Set<() => void>();

function emit(next: SoundworkSheetState) {
	if (next === state) return;
	state = next;
	listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

function getSnapshot() {
	return state;
}

/** Full sheet state; re-renders on change. */
export function useSoundworkSheet(): SoundworkSheetState {
	return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/** The soundwork whose sheet is open, or null. Re-renders on change. */
export function useActiveSoundwork(): SoundworkMapItem | null {
	return useSoundworkSheet().active;
}

/**
 * Report the soundwork the hiker is currently inside the radius of.
 * Pass null when nothing is in range.
 *
 * - Entering a radius opens its sheet (and starts playback).
 * - Staying in the same radius is a no-op, so GPS updates don't restart audio.
 * - Walking out of everything re-arms soundworks the hiker closed by hand.
 */
export function setInRangeSoundwork(next: SoundworkInRange | null) {
	// A hand-opened sheet wins over proximity until the hiker closes it.
	if (state.manual) return;

	if (!next) {
		if (state.active === null && state.dismissedId === null) return;
		emit({
			active: null,
			displayed: state.displayed,
			dismissedId: null,
			manual: false,
			distanceM: null,
		});
		return;
	}

	// Still the same soundwork: keep playback running, only track the distance.
	if (state.active?.id === next.id) {
		if (state.distanceM === next.distance_m) return;
		emit({ ...state, distanceM: next.distance_m });
		return;
	}
	// The hiker closed this one and hasn't left it yet.
	if (state.dismissedId === next.id) return;

	emit({
		active: next,
		displayed: next,
		dismissedId: null,
		manual: false,
		distanceM: next.distance_m,
	});
}

/**
 * Open the sheet for a soundwork the hiker tapped on the map, wherever they are.
 * Playback starts like it does on walking in; closing it behaves the same too.
 */
export function openSoundwork(soundwork: SoundworkMapItem) {
	// Pressable + Marker.onPress can both fire for one tap; don't restart anything.
	if (state.active?.id === soundwork.id) return;

	emit({
		active: soundwork,
		displayed: soundwork,
		dismissedId: null,
		manual: true,
		distanceM: null,
	});
}

/** Hand-close the sheet; playback stops and this soundwork stays silent until re-entered. */
export function dismissActiveSoundwork() {
	if (!state.active) return;
	emit({
		active: null,
		displayed: state.active,
		dismissedId: state.active.id,
		manual: false,
		distanceM: null,
	});
}

/** Close the sheet without silencing anything (e.g. leaving the map screen). */
export function resetActiveSoundwork() {
	if (state.active === null && state.dismissedId === null) return;
	emit({
		active: null,
		displayed: state.displayed,
		dismissedId: null,
		manual: false,
		distanceM: null,
	});
}
