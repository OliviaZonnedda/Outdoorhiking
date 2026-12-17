import { randomUUID } from "expo-crypto";
import { useEffect, useState, useSyncExternalStore } from "react";
import { supabase } from "../../../supabase";
import { getDeviceUserId } from "./deviceUser";
import type { Track } from "./types";

/**
 * The walk the hiker is doing right now.
 *
 * A session only exists when a premade track was picked on the routes page, so
 * roaming the map without a track keeps the plain map. It starts as soon as the
 * map opens for that track, can be paused (stop) and resumed, and is finished
 * either when every soundwork of the track has been heard or when the hiker
 * ends it by hand. Finishing writes the session and the soundworks they heard
 * to Supabase, which is what a mix is later built from.
 *
 * Kept in a module store for the same reason as the active track: the map, the
 * navbar and the sheets are separate screens/trees.
 */

export type TrackSessionStatus = "running" | "paused" | "finished";

export type SeenSoundwork = {
	id: string;
	/** Soundwork number as shown on the map pin. */
	number: number;
	title: string;
};

export type TrackSession = {
	id: string;
	track: Track;
	status: TrackSessionStatus;
	/** Soundworks of this track in walking order; empty until the map fetched them. */
	trackSoundworkIds: string[];
	/** When the hiker pressed start (epoch ms). */
	startedAt: number;
	/** Walk time before the current running stretch. */
	elapsedMs: number;
	/** Start of the current running stretch, or null while paused/finished. */
	runningSince: number | null;
	finishedAt: number | null;
	/** Distance walked during the session, in meters. */
	distanceM: number;
	/** Soundworks heard, in the order they were heard. */
	seen: SeenSoundwork[];
	saveStatus: "pending" | "saved" | "failed";
};

let session: TrackSession | null = null;
const listeners = new Set<() => void>();

function emit(next: TrackSession | null) {
	session = next;
	listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

function getSnapshot() {
	return session;
}

/** The walk in progress (or the one that just finished), or null. */
export function useTrackSession(): TrackSession | null {
	return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/**
 * Walk time in milliseconds, ticking once a second while running.
 * Total time for a paused or finished session.
 */
export function useSessionElapsedMs(): number {
	const current = useTrackSession();
	const runningSince = current?.runningSince ?? null;
	const [now, setNow] = useState(() => Date.now());

	useEffect(() => {
		if (runningSince === null) return;

		const timer = setInterval(() => setNow(Date.now()), 1000);
		return () => clearInterval(timer);
	}, [runningSince]);

	if (!current) return 0;
	if (runningSince === null) return current.elapsedMs;
	return current.elapsedMs + Math.max(0, now - runningSince);
}

/** track_sessions.id is a uuid column, so the id has to be a real UUID. */
function newSessionId() {
	return randomUUID();
}

function sameIds(first: string[], second: string[]) {
	return (
		first.length === second.length &&
		first.every((id, index) => id === second[index])
	);
}

/**
 * Start a brand new walk for `track`, replacing whatever came before. Used when
 * the hiker presses Start on the routes page, so the same track can be walked
 * again after it was finished.
 */
export function startTrackSession(track: Track) {
	emit({
		id: newSessionId(),
		track,
		status: "running",
		trackSoundworkIds: [],
		startedAt: Date.now(),
		elapsedMs: 0,
		runningSince: Date.now(),
		finishedAt: null,
		distanceM: 0,
		seen: [],
		saveStatus: "pending",
	});
}

/**
 * Start the walk for `track`, unless its session is already there. The map can
 * be left and re-entered (navbar) without restarting the clock, so a running,
 * paused or just-finished session is left alone.
 */
export function ensureTrackSession(track: Track) {
	if (session && session.track.id === track.id) return;

	startTrackSession(track);
}

/** Tell the session which soundworks make up the track, once the map has them. */
export function setSessionTrackSoundworks(trackId: string, ids: string[]) {
	if (!session || session.track.id !== trackId) return;
	if (sameIds(session.trackSoundworkIds, ids)) return;

	emit({ ...session, trackSoundworkIds: ids });
}

/** Stop the clock. Audio and progress stay put until the hiker resumes. */
export function pauseTrackSession() {
	if (!session || session.status !== "running") return;

	const now = Date.now();

	emit({
		...session,
		status: "paused",
		elapsedMs:
			session.elapsedMs + Math.max(0, now - (session.runningSince ?? now)),
		runningSince: null,
	});
}

/** Pick the walk back up where it stopped. */
export function resumeTrackSession() {
	if (!session || session.status !== "paused") return;

	emit({ ...session, status: "running", runningSince: Date.now() });
}

/** Add a GPS step to the walked distance; ignored unless the walk is running. */
export function addSessionDistance(meters: number) {
	if (!session || session.status !== "running") return;
	if (!Number.isFinite(meters) || meters <= 0) return;

	emit({ ...session, distanceM: session.distanceM + meters });
}

/**
 * Record a soundwork the hiker heard and save it right away. Only counts while
 * the walk is running, so pausing really pauses progress. Every soundwork is
 * saved, also ones that are not part of the current track.
 */
export function markSoundworkSeen(soundwork: SeenSoundwork) {
	if (!session || session.status !== "running") return;
	if (session.seen.some((item) => item.id === soundwork.id)) return;

	const item: SeenSoundwork = { ...soundwork };
	const next: TrackSession = { ...session, seen: [...session.seen, item] };
	emit(next);
	void saveSeenSoundwork(next, item, next.seen.length - 1);
}

/** One request per session: the parent row has to exist before its soundworks. */
const sessionRowSaves = new Map<string, Promise<boolean>>();

/**
 * Checks if a session already exist before we save sounwork rows
 * @param current Our current session, which we use to check in the database if a session already existed
 * @returns A promise. When the session is succesfully saved, it returns true
 */
function ensureSessionRow(current: TrackSession) {
	let pending = sessionRowSaves.get(current.id);
	if (!pending) {
		pending = saveSessionRow(current).then(({ error }) => {
			if (error) sessionRowSaves.delete(current.id); // let the next call try again
			return error === null;
		});
		sessionRowSaves.set(current.id, pending);
	}
	return pending;
}

async function saveSessionRow(current: TrackSession) {
	const userId = await getDeviceUserId();
	return supabase.from("track_sessions").upsert(
		{
			id: current.id,
			user_id: userId,
			track_id: current.track.id,
			track_name: current.track.name,
			started_at: new Date(current.startedAt).toISOString(),
			// NOT NULL column; the final save overwrites it with the real total.
			soundwork_count: current.seen.length,
		},
		{ onConflict: "id" },
	);
}

/**
 * Makes a database item from the seen soundwork
 * @param sessionId
 * @param item The soundwork
 * @param index The order it was found (0-based position in `seen`). Was it the first or the last?
 */
function seenRow(sessionId: string, item: SeenSoundwork, index: number) {
	return {
		session_id: sessionId,
		soundwork_id: item.id,
		soundwork_number: item.number,
		// The database counts from 1 (check constraint on seen_order).
		seen_order: index + 1,
	};
}

/**
 * Saves a seen soundwork in our current track
 * @param current The current tracksession
 * @param item The Soundwork that has been seen
 * @param index The order it was found. Was it the first or the last?
 * @returns
 */
async function saveSeenSoundwork(
	current: TrackSession,
	item: SeenSoundwork,
	index: number,
) {
	if (!(await ensureSessionRow(current))) return;
	const { error } = await supabase
		.from("track_session_soundworks")
		// Matches the primary key (session_id, seen_order).
		.upsert(seenRow(current.id, item, index), {
			onConflict: "session_id,seen_order",
		});
	if (error) console.warn("soundwork save failed", error);
}

/** Finish the walk once every soundwork of the track has been heard. */
export function finishSessionIfComplete() {
	const current = session;
	if (!current || current.status !== "running") return;

	const ids = current.trackSoundworkIds;
	if (ids.length === 0) return;
	if (!ids.every((id) => current.seen.some((item) => item.id === id))) return;

	endTrackSession();
}

/** End the walk by hand (or because the track was completed) and save it. */
export function endTrackSession() {
	if (!session || session.status === "finished") return;

	const now = Date.now();
	const finished: TrackSession = {
		...session,
		status: "finished",
		elapsedMs:
			session.elapsedMs + Math.max(0, now - (session.runningSince ?? now)),
		runningSince: null,
		finishedAt: now,
		saveStatus: "pending",
	};

	emit(finished);
	void saveSession(finished);
}

/** Try the save again after a failed (e.g. offline) attempt. */
export function retrySaveSession() {
	if (!session || session.status !== "finished") return;
	if (session.saveStatus === "saved") return;

	const retrying: TrackSession = { ...session, saveStatus: "pending" };
	emit(retrying);
	void saveSession(retrying);
}

/** Close the summary and forget the walk. */
export function dismissFinishedSession() {
	if (!session || session.status !== "finished") return;

	emit(null);
}

/** Write the finished walk. Upserts, so it is safe to run again on retry. */
async function saveSession(finished: TrackSession) {
	const userId = await getDeviceUserId();
	const { error } = await supabase.from("track_sessions").upsert(
		{
			id: finished.id,
			user_id: userId,
			track_id: finished.track.id,
			track_name: finished.track.name,
			started_at: new Date(finished.startedAt).toISOString(),
			finished_at: new Date(finished.finishedAt ?? Date.now()).toISOString(),
			duration_s: Math.round(finished.elapsedMs / 1000),
			distance_m: Math.round(finished.distanceM),
			soundwork_count: finished.seen.length,
		},
		{ onConflict: "id" },
	);

	let failed = error !== null;

	if (!failed && finished.seen.length > 0) {
		const { error: seenError } = await supabase
			.from("track_session_soundworks")
			.upsert(
				finished.seen.map((item, index) => seenRow(finished.id, item, index)),
				{ onConflict: "session_id,seen_order" },
			);

		failed = seenError !== null;
	}

	// The hiker may have started another walk in the meantime.
	if (session?.id !== finished.id) return;

	emit({ ...session, saveStatus: failed ? "failed" : "saved" });
}
