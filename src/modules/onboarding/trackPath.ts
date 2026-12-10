const CURVE_STEP_M = 6;
const CURVE_WANDER_M = 9;
const METERS_PER_DEG_LAT = 110_540;
const METERS_PER_DEG_LNG_AT_EQUATOR = 111_320;

export type LngLat = [number, number];

function splinePoint(
	p0: LngLat,
	p1: LngLat,
	p2: LngLat,
	p3: LngLat,
	t: number,
): LngLat {
	const t2 = t * t;
	const t3 = t2 * t;
	const axis = (index: 0 | 1): number =>
		0.5 *
		(2 * p1[index] +
			(-p0[index] + p2[index]) * t +
			(2 * p0[index] - 5 * p1[index] + 4 * p2[index] - p3[index]) * t2 +
			(-p0[index] + 3 * p1[index] - 3 * p2[index] + p3[index]) * t3);

	return [axis(0), axis(1)];
}

export function buildTrackPath(points: LngLat[]): LngLat[] {
	if (points.length < 2) return points;

	const metersPerLng =
		METERS_PER_DEG_LNG_AT_EQUATOR *
		Math.max(Math.cos((points[0][1] * Math.PI) / 180), 0.01);

	const path: LngLat[] = [];

	for (let i = 0; i < points.length - 1; i += 1) {
		const start = points[i];
		const end = points[i + 1];
		const before = points[i - 1] ?? start;
		const after = points[i + 2] ?? end;

		const dx = (end[0] - start[0]) * metersPerLng;
		const dy = (end[1] - start[1]) * METERS_PER_DEG_LAT;
		const length = Math.hypot(dx, dy);
		const steps = Math.max(4, Math.min(80, Math.round(length / CURVE_STEP_M)));

		const wander =
			Math.min(CURVE_WANDER_M, length * 0.12) * (i % 2 === 0 ? 1 : -1);
		const normalLng = length === 0 ? 0 : -dy / length;
		const normalLat = length === 0 ? 0 : dx / length;

		for (let step = 0; step < steps; step += 1) {
			const t = step / steps;
			const [lng, lat] = splinePoint(before, start, end, after, t);
			const bend = wander * Math.sin(Math.PI * t);

			path.push([
				lng + (normalLng * bend) / metersPerLng,
				lat + (normalLat * bend) / METERS_PER_DEG_LAT,
			]);
		}
	}

	path.push(points[points.length - 1]);
	return path;
}
