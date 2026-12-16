import * as Location from "expo-location";
import { useCallback, useEffect, useRef, useState } from "react";
import { resetActiveSoundwork, setInRangeSoundwork } from "./activeSoundwork";
import type {
	Coordinates,
	ProximityStatus,
	SoundworkInRange,
	SoundworkMapItem,
} from "./types";

const EARTH_RADIUS_M = 6_371_000;

const EXIT_RADIUS_FACTOR = 1.15;
const EXIT_RADIUS_MARGIN_M = 8;

// NIEUW: metingen slechter dan dit (in meter) worden genegeerd
const MAX_ACCURACY_M = 30;
// NIEUW: een "laatst bekende" positie mag niet ouder zijn dan dit (in ms)
const MAX_LAST_KNOWN_AGE_MS = 30_000;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

export function distanceInMeters(from: Coordinates, to: Coordinates): number {
	const dLat = toRadians(to.lat - from.lat);
	const dLng = toRadians(to.lng - from.lng);
	const h =
		Math.sin(dLat / 2) ** 2 +
		Math.cos(toRadians(from.lat)) *
			Math.cos(toRadians(to.lat)) *
			Math.sin(dLng / 2) ** 2;
	return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

function findInRangeSoundwork(
	soundworks: SoundworkMapItem[],
	position: Coordinates,
	previous: SoundworkInRange | null,
): SoundworkInRange | null {
	let nearest: SoundworkInRange | null = null;

	for (const soundwork of soundworks) {
		const distance = distanceInMeters(position, soundwork);
		const limit =
			previous?.id === soundwork.id
				? Math.max(
						soundwork.radius_m * EXIT_RADIUS_FACTOR,
						soundwork.radius_m + EXIT_RADIUS_MARGIN_M,
					)
				: soundwork.radius_m;

		if (distance > limit) continue;
		const candidate = { ...soundwork, distance_m: distance };
		if (!nearest || playsBefore(candidate, nearest)) nearest = candidate;
	}

	return nearest;
}

/**
 * Which of two soundworks in range plays: the one with the higher zone
 * priority (lower number, set in the admin's Map page), else the nearest.
 */
function playsBefore(a: SoundworkInRange, b: SoundworkInRange): boolean {
	const pa = a.priority ?? Number.POSITIVE_INFINITY;
	const pb = b.priority ?? Number.POSITIVE_INFINITY;
	if (pa !== pb) return pa < pb;
	return a.distance_m < b.distance_m;
}

export type ProximityResult = {
	status: ProximityStatus;

	error: string;

	position: Coordinates | null;

	inRange: SoundworkInRange | null;
};

export function useProximitySoundwork(
	soundworks: SoundworkMapItem[],
): ProximityResult {
	const [status, setStatus] = useState<ProximityStatus>("pending");
	const [error, setError] = useState("");
	const [position, setPosition] = useState<Coordinates | null>(null);
	const [inRange, setInRange] = useState<SoundworkInRange | null>(null);

	const soundworksRef = useRef(soundworks);
	const positionRef = useRef<Coordinates | null>(null);
	const previousRef = useRef<SoundworkInRange | null>(null);

	const evaluate = useCallback((next: Coordinates) => {
		const nearest = findInRangeSoundwork(
			soundworksRef.current,
			next,
			previousRef.current,
		);

		previousRef.current = nearest;
		setInRange(nearest);
		setInRangeSoundwork(nearest);
	}, []);

	const applyPosition = useCallback(
		(next: Coordinates) => {
			positionRef.current = next;
			setPosition(next);
			evaluate(next);
		},
		[evaluate],
	);

	useEffect(() => {
		soundworksRef.current = soundworks;

		if (positionRef.current) evaluate(positionRef.current);
	}, [soundworks, evaluate]);

	useEffect(() => {
		let cancelled = false;
		let subscription: Location.LocationSubscription | null = null;

		(async () => {
			try {
				const permission = await Location.requestForegroundPermissionsAsync();
				if (cancelled) return;

				if (permission.status !== "granted") {
					setStatus("denied");
					setError("Locatietoegang is nodig om geluidswerken af te spelen.");
					return;
				}

				// NIEUW: alleen een recente en redelijk nauwkeurige positie gebruiken
				const lastKnown = await Location.getLastKnownPositionAsync({
					maxAge: MAX_LAST_KNOWN_AGE_MS,
					requiredAccuracy: MAX_ACCURACY_M,
				});
				if (!cancelled && lastKnown) {
					applyPosition({
						lat: lastKnown.coords.latitude,
						lng: lastKnown.coords.longitude,
					});
				}

				subscription = await Location.watchPositionAsync(
					{
						accuracy: Location.Accuracy.Highest, // NIEUW
						distanceInterval: 2, // NIEUW (was 10)
						timeInterval: 1_000, // NIEUW (was 5_000)
					},
					(update) => {
						// NIEUW: slechte metingen overslaan
						const accuracy = update.coords.accuracy;
						if (accuracy != null && accuracy > MAX_ACCURACY_M) return;

						applyPosition({
							lat: update.coords.latitude,
							lng: update.coords.longitude,
						});
					},
					(reason) => {
						setStatus("error");
						setError(reason);
					},
				);

				if (cancelled) {
					subscription.remove();
					return;
				}

				setStatus("ready");
			} catch (err) {
				if (cancelled) return;
				setStatus("error");
				setError(
					err instanceof Error ? err.message : "Kon je positie niet volgen.",
				);
			}
		})();

		return () => {
			cancelled = true;
			subscription?.remove();

			resetActiveSoundwork();
		};
	}, [applyPosition]);

	return { status, error, position, inRange };
}
