import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useSyncExternalStore } from "react";

export type WalkerAnswer = "echt_wel" | "een_beetje" | "geen_fan";
export type TimeAnswer = "best_veel" | "gemiddeld" | "niet_veel";
export type RouteLevel = "mini" | "gemiddeld" | "lang";

type State = {
	loaded: boolean;
	done: boolean;
	name: string;
	walker: WalkerAnswer | null;
	time: TimeAnswer | null;
};

const KEY_DONE = "onboarding.done";
const KEY_NAME = "onboarding.name";

let state: State = {
	loaded: false,
	done: false,
	name: "",
	walker: null,
	time: null,
};
const listeners = new Set<() => void>();

function update(patch: Partial<State>) {
	state = { ...state, ...patch };
	for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

let loading: Promise<void> | null = null;

function load(): Promise<void> {
	loading ??= (async () => {
		try {
			const [done, name] = await Promise.all([
				AsyncStorage.getItem(KEY_DONE),
				AsyncStorage.getItem(KEY_NAME),
			]);
			update({ loaded: true, done: done === "1", name: name ?? "" });
		} catch {
			update({ loaded: true });
		}
	})();
	return loading;
}

/** Onboarding status, the name and the two answers. Also loads them from storage. */
export function useOnboarding(): State {
	useEffect(() => {
		load();
	}, []);
	return useSyncExternalStore(
		subscribe,
		() => state,
		() => state,
	);
}

export function setName(name: string) {
	update({ name });
	AsyncStorage.setItem(KEY_NAME, name).catch(() => {});
}

export function setWalker(walker: WalkerAnswer) {
	update({ walker });
}

export function setTime(time: TimeAnswer) {
	update({ time });
}

/** The state changes first, so navigating straight after this call is safe. */
export function completeOnboarding() {
	update({ done: true });
	AsyncStorage.setItem(KEY_DONE, "1").catch(() => {});
}

const LEVELS: RouteLevel[] = ["mini", "gemiddeld", "lang"];
const WALKER_SCORE: Record<WalkerAnswer, number> = {
	geen_fan: 0,
	een_beetje: 1,
	echt_wel: 2,
};
const TIME_SCORE: Record<TimeAnswer, number> = {
	niet_veel: 0,
	gemiddeld: 1,
	best_veel: 2,
};

/** The more limiting answer decides the route. */
export function routeLevel(walker: WalkerAnswer, time: TimeAnswer): RouteLevel {
	return LEVELS[Math.min(WALKER_SCORE[walker], TIME_SCORE[time])];
}

/** For testing: forget the name, the answers and that onboarding was done. */
export function resetOnboarding() {
	update({ done: false, name: "", walker: null, time: null });
	AsyncStorage.multiRemove([KEY_DONE, KEY_NAME]).catch(() => {});
}
