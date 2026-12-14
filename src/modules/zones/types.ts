/** Coordinates are always [longitude, latitude] (GeoJSON / MapLibre order). */
export type LngLat = [number, number];

/** GeoJSON Polygon with one closed outer ring. */
export type ZonePolygon = { type: "Polygon"; coordinates: LngLat[][] };

/**
 * The zone fields of a soundwork, drawn in the admin's Map page.
 * The soundwork's own lat/lng is the landmark and is never shown as a zone.
 */
export type SoundworkZone = {
	id: string;
	/** Drawn zone, or null when the admin hasn't drawn one. */
	area: ZonePolygon | null;
	color: string;
	/** 1 = highest. When the hiker is inside several radii, the lowest number plays. */
	priority: number;
};

/** The client's illustrated map, stretched over 4 corners. */
export type MapOverlay = {
	id: string;
	image_url: string;
	/** Top-left, top-right, bottom-right, bottom-left. */
	coordinates: [LngLat, LngLat, LngLat, LngLat];
	opacity: number;
};
