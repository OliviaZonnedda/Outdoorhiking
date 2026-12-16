import type { SymbolLayerSpecification } from "@maplibre/maplibre-react-native";
import type { LngLat } from "./pinLayout";

/** Kasteel Den Brandt. */
export const CASTLE_COORDS: LngLat = [4.40583, 51.18306];
/** Follie-huisje: centre of the building in OSM. */
export const FOLLIE_COORDS: LngLat = [4.4047755, 51.1818274];

/** Bridges over the water, with the width of the water under them in meters. */
export const BRIDGES: { coords: LngLat; spanM: number }[] = [
	{ coords: [4.40637, 51.182379], spanM: 26 },
	{ coords: [4.405482, 51.183405], spanM: 14 },
];

export const MONUMENTS: LngLat[] = [
	[4.404212, 51.179764],
	[4.408369, 51.187586],
	[4.414611, 51.18395],
	[4.413399, 51.181484],
];

export const RESTO: LngLat[] = [
	[4.410528386988158, 51.18586777818387],
	[4.405593004303896, 51.18411944286019],
];

/** Park entrances: where a road or path crosses the park edge in OSM. */
export const ENTRANCES: { name: string; coords: LngLat }[] = [
	{ name: "Vijverlaan", coords: [4.403691, 51.179153] },
	{ name: "Kastanjelaan", coords: [4.40042, 51.181343] },
	{ name: "Hagedoornlaan", coords: [4.399647, 51.182363] },
	{ name: "Trappen noordzijde", coords: [4.404366, 51.187589] },
	{ name: "Kasteeldreef", coords: [4.406472, 51.183695] },
];

/** Landmarks have their base size at the start zoom and scale with the zoom. */
const ICON_ZOOM_REF = 16;

/** Width or height of a landmark icon at `zoom`, kept between `min` and `max`. */
export function iconSizeAtZoom(
	base: number,
	min: number,
	max: number,
	zoom: number,
): number {
	const size = base * 2 ** ((zoom - ICON_ZOOM_REF) * 0.7);
	return Math.min(max, Math.max(min, size));
}

/** Ground size of one screen pixel at a latitude and zoom. */
export function metersPerPixel(lat: number, zoom: number): number {
	return (
		(156543.03392 * Math.cos((lat * Math.PI) / 180)) / Math.pow(2, zoom)
	);
}

/** Natural width in pixels of assets/map/forest-tree.png. */
export const TREE_IMAGE_WIDTH_PX = 45;
const TREE_BASE_PX = 10;
const TREE_MIN_PX = 8;
const TREE_MAX_PX = 20;

function treeIconScale(zoom: number): number {
	const px = TREE_BASE_PX * Math.pow(2, (zoom - ICON_ZOOM_REF) * 0.7);
	const clamped = Math.min(TREE_MAX_PX, Math.max(TREE_MIN_PX, px));
	return clamped / TREE_IMAGE_WIDTH_PX;
}

/** Icon size of the forest-tree image per zoom, for the symbol layer. */
export const TREE_ICON_SIZE: NonNullable<
	SymbolLayerSpecification["layout"]
>["icon-size"] = [
	"interpolate",
	["linear"],
	["zoom"],
	...[12, 14, 15, 16, 17, 18, 20].flatMap((z) => [
		z,
		Number(treeIconScale(z).toFixed(3)),
	]),
];
