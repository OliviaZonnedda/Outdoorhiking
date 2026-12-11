import { useMemo } from "react";

export type LngLat = [number, number];

const METERS_PER_DEG_LAT = 110_540;
const METERS_PER_DEG_LNG_AT_EQUATOR = 111_320;

/** Deep zoom: only the nearest items keep a pin. */
const PIN_NEAR_ZOOM = 17;
const PIN_NEAREST_COUNT = 4;
/** How far a bubble stays from the screen edge, in px. */
export const EDGE_MARGIN = 30;
/** Size of a pin on the map. The pin draws above its tip, which is the anchor. */
const PIN_WIDTH_PX = 32;
const PIN_HEIGHT_PX = 53;

/** What the camera reports. `bearing` is optional and defaults to 0. */
export type MapRegion = {
	center: LngLat;
	zoom: number;
	bearing?: number;
};

export type Viewport = { width: number; height: number };

/** Anything with a position can be laid out. */
export type PinItem = { lng: number; lat: number };

export type EdgePlacement<T> = {
	item: T;
	/** Screen position of the bubble's centre, clamped to the edge. */
	x: number;
	y: number;
	/** Rotation in degrees, so the bubble's point turns to the item. */
	angle: number;
};

export type PinLayout<T> = {
	/** Items that get a normal pin on the map. */
	pins: T[];
	/** Items outside the screen, as edge bubbles. */
	edges: EdgePlacement<T>[];
};

/** Space kept free at the top and bottom, for bars that cover the map. */
export type EdgeMargins = { top: number; bottom: number };

function distanceMeters(a: LngLat, b: LngLat): number {
	const dLat = (((b[1] - a[1]) * Math.PI) / 180) * METERS_PER_DEG_LAT;
	const lat = (((a[1] + b[1]) / 2) * Math.PI) / 180;
	const dLng =
		(((b[0] - a[0]) * Math.PI) / 180) *
		METERS_PER_DEG_LNG_AT_EQUATOR *
		Math.cos(lat);
	return Math.hypot(dLat, dLng);
}

/** Web-mercator y: 0 at the north pole, growing towards the south. */
function mercatorY(lat: number): number {
	const clamped = Math.max(-85.05112878, Math.min(85.05112878, lat));
	const rad = (clamped * Math.PI) / 180;
	return (1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2;
}

function clamp(value: number, min: number, max: number): number {
	return Math.min(Math.max(value, min), max);
}

/**
 * Screen position (px, y down) of a point, for the camera and the viewport.
 * Same maths as the map's own projection, so pin and bubble line up.
 */
export function projectToScreen(
	coords: LngLat,
	region: MapRegion,
	viewport: Viewport,
): { x: number; y: number } {
	const world = 512 * 2 ** region.zoom;
	const dx = ((coords[0] - region.center[0]) / 360) * world;
	// North has a smaller mercator y, and the screen's y grows downwards.
	const dy = (mercatorY(coords[1]) - mercatorY(region.center[1])) * world;

	// The map turns against the bearing: at bearing 90 east is at the top.
	const bearing = ((region.bearing ?? 0) * Math.PI) / 180;
	const cos = Math.cos(bearing);
	const sin = Math.sin(bearing);

	return {
		x: viewport.width / 2 + dx * cos + dy * sin,
		y: viewport.height / 2 - dx * sin + dy * cos,
	};
}

/**
 * Which items keep a pin, and where the others become edge bubbles.
 * An item that is not one of the 4 nearest (deep zoom) is in neither list.
 */
export function layoutPins<T extends PinItem>(
	items: readonly T[],
	region: MapRegion | null,
	viewport: Viewport,
	margins: EdgeMargins = { top: EDGE_MARGIN, bottom: EDGE_MARGIN },
): PinLayout<T> {
	if (!region) return { pins: [], edges: [] };

	let nearest: Set<number> | null = null;
	if (region.zoom >= PIN_NEAR_ZOOM) {
		nearest = new Set(
			items
				.map((item, index) => ({
					index,
					away: distanceMeters(region.center, [item.lng, item.lat]),
				}))
				.sort((a, b) => a.away - b.away)
				.slice(0, PIN_NEAREST_COUNT)
				.map((entry) => entry.index),
		);
	}

	const pins: T[] = [];
	const edges: EdgePlacement<T>[] = [];
	const minY = margins.top;
	const maxY = Math.max(minY, viewport.height - margins.bottom);

	items.forEach((item, index) => {
		if (nearest && !nearest.has(index)) return;

		const point = projectToScreen([item.lng, item.lat], region, viewport);

		// The pin draws above its tip, so it is inside only when the whole icon
		// fits on screen.
		const inside =
			point.x - PIN_WIDTH_PX / 2 > 0 &&
			point.x + PIN_WIDTH_PX / 2 < viewport.width &&
			point.y - PIN_HEIGHT_PX > 0 &&
			point.y < viewport.height;

		if (inside) {
			pins.push(item);
			return;
		}

		edges.push({
			item,
			x: clamp(point.x, EDGE_MARGIN, viewport.width - EDGE_MARGIN),
			y: clamp(point.y, minY, maxY),
			angle:
				(Math.atan2(
					-(point.x - viewport.width / 2),
					point.y - viewport.height / 2,
				) *
					180) /
				Math.PI,
		});
	});

	return { pins, edges };
}

/** Memoised `layoutPins`, ready for a screen. */
export function usePinLayout<T extends PinItem>(
	items: readonly T[],
	region: MapRegion | null,
	viewport: Viewport,
	margins: EdgeMargins,
): PinLayout<T> {
	return useMemo(
		() => layoutPins(items, region, viewport, margins),
		[
			items,
			region,
			viewport.width,
			viewport.height,
			margins.top,
			margins.bottom,
		],
	);
}
