/**
 * Integration test for saving activated soundworks during a track session.
 * Runs with jest.integration.config.js (plain Node, real fetch), not the
 * jest-expo preset, whose fetch never reaches the network.
 *
 * Runs the manual test flow against the REAL Supabase database:
 *   1. Start a walk and activate a soundwork of the track: the session row
 *      appears immediately (finished_at still empty) together with its
 *      soundwork row (seen_order 1; the database counts from 1).
 *   2. Activate a soundwork that is NOT part of the track: it is saved too,
 *      with seen_order 2.
 *   3. End the walk: finished_at, duration_s, distance_m and soundwork_count
 *      are filled in.
 *
 * Every step, success or error, is written to
 * test-results/trackSession.integration.json.
 *
 * Run with:  npm run test:integration
 * Needs EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_KEY, from the
 * environment or from .env.local / .env in the project root.
 * The rows it creates are deleted afterwards; set KEEP_TEST_DATA=1 to keep
 * them and inspect them in Supabase.
 */
// TypeScript 6 no longer loads @types packages automatically; this test runs in Node.
/// <reference types="node" />
import { afterAll, beforeAll, describe, expect, jest, test } from "@jest/globals";
import fs from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";

// expo-crypto is a native module that does not exist under Jest; Node's
// crypto makes the same kind of UUID. The ids are kept so the test knows
// which session the code created.
const mockCreatedIds: string[] = [];
jest.mock("expo-crypto", () => ({
	randomUUID: () => {
		const id = jest.requireActual<typeof import("node:crypto")>("node:crypto").randomUUID();
		mockCreatedIds.push(id);
		return id;
	},
}));

jest.setTimeout(60_000);

type StepResult = {
	step: string;
	status: "passed" | "failed" | "skipped";
	details?: unknown;
	error?: string;
	stack?: string;
};

const report = {
	startedAt: new Date().toISOString(),
	finishedAt: "",
	sessionId: null as string | null,
	steps: [] as StepResult[],
	/** Everything the code under test logged with console.warn / console.error. */
	loggedErrors: [] as string[],
	/**
	 * Every write trackSession.ts made, with Supabase's answer. The code does not
	 * log all of its errors, so this is where a rejected save shows up.
	 */
	databaseWrites: [] as {
		table: string;
		operation: string;
		status: number | null;
		error: string | null;
	}[],
	cleanup: null as StepResult | null,
};

/**
 * Wrap supabase.from so the outcome of every upsert/insert is recorded in the
 * report. The requests themselves are not changed.
 */
function recordWrites(client: SupabaseModule["supabase"]) {
	const originalFrom = client.from.bind(client);

	jest.spyOn(client, "from").mockImplementation(((table: string) => {
		const builder = originalFrom(table) as unknown as Record<string, unknown>;

		for (const operation of ["upsert", "insert"] as const) {
			const original = (builder[operation] as (...args: unknown[]) => PromiseLike<unknown>).bind(builder);

			builder[operation] = (...args: unknown[]) => {
				const query = original(...args) as PromiseLike<{ status?: number; error: unknown }> & {
					then: PromiseLike<unknown>["then"];
				};
				const originalThen = query.then.bind(query);

				query.then = ((onFulfilled, onRejected) =>
					originalThen((result) => {
						report.databaseWrites.push({
							table,
							operation,
							status: result.status ?? null,
							error: result.error ? describeError(result.error) : null,
						});
						return result;
					}).then(onFulfilled, onRejected)) as typeof query.then;

				return query;
			};
		}

		return builder;
	}) as unknown as typeof client.from);
}

const REPORT_PATH = path.join(process.cwd(), "test-results", "trackSession.integration.json");

/** Run one step, record its outcome, and rethrow so Jest also marks it failed. */
async function step(name: string, run: () => Promise<unknown>) {
	try {
		const details = await run();
		report.steps.push({ step: name, status: "passed", details });
	} catch (error) {
		const stack =
			error && typeof error === "object" && "stack" in error
				? String((error as { stack: unknown }).stack)
				: undefined;
		report.steps.push({ step: name, status: "failed", error: describeError(error), stack });
		throw error;
	}
}

function describeError(error: unknown): string {
	// Duck-typed on purpose: errors from Node itself (fetch) come from another
	// realm than Jest's sandbox, so `instanceof Error` is false for them, and
	// Supabase errors carry code/details/hint next to the message.
	if (error && typeof error === "object" && "message" in error) {
		const { message, code, details, hint, cause } = error as Record<string, unknown>;
		return [
			code ? `[${String(code)}]` : "",
			String(message),
			details ? `details: ${String(details)}` : "",
			hint ? `hint: ${String(hint)}` : "",
			cause ? `cause: ${describeError(cause)}` : "",
		]
			.filter(Boolean)
			.join(" ");
	}
	if (typeof error === "string") return error;
	try {
		return JSON.stringify(error);
	} catch {
		return String(error);
	}
}

/** Jest does not read .env files, so load them like the Expo CLI would. */
function loadEnvFiles() {
	for (const file of [".env.local", ".env"]) {
		const full = path.join(process.cwd(), file);
		if (!fs.existsSync(full)) continue;

		const values = parseEnv(fs.readFileSync(full, "utf8")) as Record<string, string>;
		for (const [key, value] of Object.entries(values)) {
			if (process.env[key] === undefined) process.env[key] = value;
		}
	}
}

/** The saves run in the background, so poll the database until `check` passes. */
async function waitFor<T>(
	description: string,
	check: () => Promise<T | null>,
	timeoutMs = 15_000,
): Promise<T> {
	const deadline = Date.now() + timeoutMs;
	let lastError: unknown = null;

	while (Date.now() < deadline) {
		try {
			const result = await check();
			if (result !== null) return result;
		} catch (error) {
			lastError = error;
		}
		await new Promise((resolve) => setTimeout(resolve, 300));
	}

	throw new Error(
		`Timed out after ${timeoutMs} ms waiting for: ${description}` +
			(lastError ? ` (last error: ${describeError(lastError)})` : "") +
			(report.loggedErrors.length ? ` (logged: ${report.loggedErrors.join(" | ")})` : ""),
	);
}

type SessionModule = typeof import("../trackSession");
type SupabaseModule = typeof import("../../../../supabase");
type SoundworkRow = { id: string; title: string; sound_number: number };

let trackSession: SessionModule;
let supabase: SupabaseModule["supabase"];
let track: import("../types").Track;
let trackSoundworkIds: string[] = [];
let onTrackSoundwork: SoundworkRow;
let offTrackSoundwork: SoundworkRow | null = null;
let sessionId: string;

describe("track session: saving activated soundworks (real database)", () => {
	beforeAll(async () => {
		// Capture what the code logs instead of printing it.
		for (const method of ["warn", "error"] as const) {
			jest.spyOn(console, method).mockImplementation((...args: unknown[]) => {
				report.loggedErrors.push(args.map(describeError).join(" "));
			});
		}

		await step("setup: load Supabase config and test data", async () => {
			loadEnvFiles();
			if (!process.env.EXPO_PUBLIC_SUPABASE_URL || !process.env.EXPO_PUBLIC_SUPABASE_KEY) {
				throw new Error(
					"EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_KEY are not set (environment, .env.local or .env)",
				);
			}

			// Loaded only now, so the client is created with the loaded env.
			// require() and not import(): Jest cannot run dynamic import() without
			// the experimental VM modules flag.
			/* eslint-disable @typescript-eslint/no-require-imports */
			supabase = (require("../../../../supabase") as SupabaseModule).supabase;
			trackSession = require("../trackSession") as SessionModule;
			const { TRACK_COLUMNS } = require("../types") as typeof import("../types");
			/* eslint-enable @typescript-eslint/no-require-imports */
			recordWrites(supabase);

			// A track that has at least one soundwork.
			const { data: link, error: linkError } = await supabase
				.from("track_soundworks")
				.select("track_id")
				.limit(1)
				.maybeSingle();
			if (linkError) throw linkError;
			if (!link) throw new Error("track_soundworks is empty: no track to walk");

			const { data: trackRow, error: trackError } = await supabase
				.from("tracks")
				.select(TRACK_COLUMNS)
				.eq("id", link.track_id)
				.single();
			if (trackError) throw trackError;
			track = trackRow as import("../types").Track;

			const { data: links, error: linksError } = await supabase
				.from("track_soundworks")
				.select("soundwork_id, position")
				.eq("track_id", track.id)
				.order("position");
			if (linksError) throw linksError;
			trackSoundworkIds = (links ?? []).map((row) => row.soundwork_id as string);

			const { data: onTrack, error: onTrackError } = await supabase
				.from("soundworks")
				.select("id, title, sound_number")
				.eq("id", trackSoundworkIds[0])
				.single();
			if (onTrackError) throw onTrackError;
			onTrackSoundwork = onTrack as SoundworkRow;

			const { data: offTrack, error: offTrackError } = await supabase
				.from("soundworks")
				.select("id, title, sound_number")
				.not("id", "in", `(${trackSoundworkIds.join(",")})`)
				.limit(1)
				.maybeSingle();
			if (offTrackError) throw offTrackError;
			offTrackSoundwork = (offTrack as SoundworkRow | null) ?? null;

			return {
				track: { id: track.id, name: track.name },
				trackSoundworkCount: trackSoundworkIds.length,
				onTrackSoundwork,
				offTrackSoundwork,
			};
		});
	});

	afterAll(async () => {
		trackSession?.dismissFinishedSession();

		if (sessionId && process.env.KEEP_TEST_DATA !== "1") {
			// Children first because of the foreign key.
			const { error: childError } = await supabase
				.from("track_session_soundworks")
				.delete()
				.eq("session_id", sessionId);
			const { error: parentError } = await supabase
				.from("track_sessions")
				.delete()
				.eq("id", sessionId);

			report.cleanup =
				childError || parentError
					? {
							step: "cleanup: delete test rows",
							status: "failed",
							error: describeError(childError ?? parentError),
						}
					: { step: "cleanup: delete test rows", status: "passed" };
		} else {
			report.cleanup = {
				step: "cleanup: delete test rows",
				status: "skipped",
				details: sessionId ? "KEEP_TEST_DATA=1" : "no session was created",
			};
		}

		report.finishedAt = new Date().toISOString();
		fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
		fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2));
		jest.restoreAllMocks();
	});

	test("1. activating a track soundwork saves the session and the soundwork right away", async () => {
		await step("1. activate a soundwork of the track", async () => {
			trackSession.startTrackSession(track);
			trackSession.setSessionTrackSoundworks(track.id, trackSoundworkIds);

			sessionId = mockCreatedIds[mockCreatedIds.length - 1];
			report.sessionId = sessionId;

			trackSession.markSoundworkSeen({
				id: onTrackSoundwork.id,
				number: Number(onTrackSoundwork.sound_number),
				title: onTrackSoundwork.title,
			});

			const sessionRow = await waitFor("track_sessions row", async () => {
				const { data, error } = await supabase
					.from("track_sessions")
					.select("*")
					.eq("id", sessionId)
					.maybeSingle();
				if (error) throw error;
				return data;
			});
			expect(sessionRow.finished_at).toBeNull();
			expect(sessionRow.track_id).toBe(track.id);

			const soundworkRow = await waitFor("soundwork row with seen_order 1", async () => {
				const { data, error } = await supabase
					.from("track_session_soundworks")
					.select("*")
					.eq("session_id", sessionId)
					.eq("seen_order", 1)
					.maybeSingle();
				if (error) throw error;
				return data;
			});
			expect(soundworkRow.soundwork_id).toBe(onTrackSoundwork.id);

			return { sessionRow, soundworkRow };
		});
	});

	test("2. a soundwork outside the track is saved too, as seen_order 2", async () => {
		if (!offTrackSoundwork) {
			report.steps.push({
				step: "2. activate a soundwork outside the track",
				status: "skipped",
				details: "every soundwork in the database belongs to this track",
			});
			return;
		}
		const offTrack = offTrackSoundwork;

		await step("2. activate a soundwork outside the track", async () => {
			trackSession.markSoundworkSeen({
				id: offTrack.id,
				number: Number(offTrack.sound_number),
				title: offTrack.title,
			});

			const soundworkRow = await waitFor("soundwork row with seen_order 2", async () => {
				const { data, error } = await supabase
					.from("track_session_soundworks")
					.select("*")
					.eq("session_id", sessionId)
					.eq("seen_order", 2)
					.maybeSingle();
				if (error) throw error;
				return data;
			});
			expect(soundworkRow.soundwork_id).toBe(offTrack.id);

			return { soundworkRow };
		});
	});

	test("3. ending the walk fills in the finishing fields", async () => {
		await step("3. end the walk", async () => {
			trackSession.endTrackSession();

			const sessionRow = await waitFor("track_sessions.finished_at filled in", async () => {
				const { data, error } = await supabase
					.from("track_sessions")
					.select("*")
					.eq("id", sessionId)
					.maybeSingle();
				if (error) throw error;
				return data?.finished_at ? data : null;
			});

			const expectedCount = offTrackSoundwork ? 2 : 1;
			expect(sessionRow.duration_s).not.toBeNull();
			expect(sessionRow.distance_m).not.toBeNull();
			expect(sessionRow.soundwork_count).toBe(expectedCount);

			const { data: soundworkRows, error } = await supabase
				.from("track_session_soundworks")
				.select("*")
				.eq("session_id", sessionId)
				.order("seen_order");
			if (error) throw error;
			expect(soundworkRows).toHaveLength(expectedCount);

			return { sessionRow, soundworkRows };
		});
	});
});
