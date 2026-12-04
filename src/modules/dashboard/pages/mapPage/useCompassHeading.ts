import * as Location from "expo-location";
import { useEffect, useState } from "react";

/**
 
Direction the phone is pointing, in degrees clockwise from north.*
The location pointer is rotated with this, so it shows where the hiker is
looking rather than where they happen to be walking. null until the first
compass reading arrives (or when the device has no usable compass).*/
export function useCompassHeading(): number | null {
	const [heading, setHeading] = useState<number | null>(null);

	useEffect(() => {
		let cancelled = false;
		let subscription: Location.LocationSubscription | null = null;

		Location.watchHeadingAsync((update) => {
			if (cancelled) return;

			// trueHeading points at true north but needs location permission; fall
			// back to magnetic north when it is not available.
			const degrees =
				update.trueHeading >= 0 ? update.trueHeading : update.magHeading;

			setHeading(degrees >= 0 ? degrees : null);
		})
			.then((started) => {
				if (cancelled) {
					started.remove();
					return;
				}

				subscription = started;
			})
			.catch(() => {
				if (!cancelled) setHeading(null);
			});

		return () => {
			cancelled = true;
			subscription?.remove();
		};
	}, []);

	return heading;
}
