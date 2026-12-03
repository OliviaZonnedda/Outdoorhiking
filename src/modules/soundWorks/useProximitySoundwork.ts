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
		if (!nearest || distance < nearest.distance_m) {
			nearest = { ...soundwork, distance_m: distance };
		}
	}

	return nearest;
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
					setError("Location permission is needed to play soundworks.");
					return;
				}

				const lastKnown = await Location.getLastKnownPositionAsync();
				if (!cancelled && lastKnown) {
					applyPosition({
						lat: lastKnown.coords.latitude,
						lng: lastKnown.coords.longitude,
					});
				}

				subscription = await Location.watchPositionAsync(
					{
						accuracy: Location.Accuracy.High,
						distanceInterval: 10,
						timeInterval: 5_000,
					},
					(update) => {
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
					err instanceof Error ? err.message : "Could not track your position.",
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
