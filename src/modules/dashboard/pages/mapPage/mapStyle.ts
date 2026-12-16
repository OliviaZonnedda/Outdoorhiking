import { YELLOW } from "@/modules/onboarding/components/OnboardingUI";
import type { Map } from "@maplibre/maplibre-react-native";
import type { ComponentProps } from "react";

export type MapStyle = ComponentProps<typeof Map>["mapStyle"];

/** The old base map. Not used by the new look; kept in case something imports it. */
export const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";

// Change the palette here; every layer reads from it.
export const COLORS = {
	background: "#ffffff",
	water: "#d6d6f3",
	waterEdge: "#b4b4de",
	parkFill: "#fffffa",
	parkLine: YELLOW,
	path: YELLOW,
	pathHalo: "#FFFFFF",
	road: "#efefef",
	roadCasing: "#d5d5d5",
	building: "#f4f4f4",
	pinGrey: "#959595",
	pinGreyDot: "#D9D9D9",
	pinActive: "#000000",
};

/** Round caps and joins, so every line reads as hand-drawn. */
const ROUND = { "line-cap": "round", "line-join": "round" };

const ROAD_CLASSES = [
	"motorway",
	"trunk",
	"primary",
	"secondary",
	"tertiary",
	"minor",
	"service",
];

function classFilter(classes: string[]) {
	return ["in", ["get", "class"], ["literal", classes]];
}

const MAP_STYLE = {
	version: 8,
	sources: {
		openmaptiles: {
			type: "vector",
			url: "https://tiles.openfreemap.org/planet",
			attribution:
				'<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> <a href="https://www.openmaptiles.org/" target="_blank">© OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>',
		},
	},
	layers: [
		{
			id: "background",
			type: "background",
			paint: { "background-color": COLORS.background },
		},
		{
			id: "park-fill",
			type: "fill",
			source: "openmaptiles",
			"source-layer": "park",
			paint: { "fill-color": COLORS.parkFill },
		},
		{
			id: "park-line",
			type: "line",
			source: "openmaptiles",
			"source-layer": "park",
			layout: ROUND,
			paint: {
				"line-color": COLORS.parkLine,
				"line-width": ["interpolate", ["linear"], ["zoom"], 12, 1, 17, 2.2],
			},
		},
		{
			id: "water",
			type: "fill",
			source: "openmaptiles",
			"source-layer": "water",
			paint: {
				"fill-color": COLORS.water,
				"fill-outline-color": COLORS.waterEdge,
			},
		},
		{
			id: "waterway",
			type: "line",
			source: "openmaptiles",
			"source-layer": "waterway",
			layout: ROUND,
			paint: {
				"line-color": COLORS.water,
				"line-width": [
					"interpolate",
					["linear"],
					["zoom"],
					11,
					1.2,
					14,
					2,
					17,
					3.5,
					20,
					7,
				],
			},
		},
		{
			id: "buildings",
			type: "fill",
			source: "openmaptiles",
			"source-layer": "building",
			minzoom: 14,
			paint: { "fill-color": COLORS.building },
		},
		// ── driving roads: grey band with a darker edge ──
		{
			id: "road-casing",
			type: "line",
			source: "openmaptiles",
			"source-layer": "transportation",
			filter: classFilter(ROAD_CLASSES),
			layout: ROUND,
			paint: {
				"line-color": COLORS.roadCasing,
				"line-width": ["interpolate", ["linear"], ["zoom"], 12, 2, 17, 5.2],
			},
		},
		{
			id: "roads",
			type: "line",
			source: "openmaptiles",
			"source-layer": "transportation",
			filter: classFilter(ROAD_CLASSES),
			layout: ROUND,
			paint: {
				"line-color": COLORS.road,
				"line-width": ["interpolate", ["linear"], ["zoom"], 12, 1.2, 17, 4.2],
			},
		},
		// ── footpaths: yellow, with a light gap around them ──
		{
			id: "path-halo",
			type: "line",
			source: "openmaptiles",
			"source-layer": "transportation",
			filter: classFilter(["path", "track"]),
			layout: ROUND,
			paint: {
				"line-color": COLORS.pathHalo,
				"line-width": ["interpolate", ["linear"], ["zoom"], 14, 8.5, 18, 13],
			},
		},
		{
			id: "paths",
			type: "line",
			source: "openmaptiles",
			"source-layer": "transportation",
			filter: classFilter(["path", "track"]),
			layout: ROUND,
			paint: {
				"line-color": COLORS.path,
				"line-width": ["interpolate", ["linear"], ["zoom"], 14, 1.3, 18, 3.8],
			},
		},
	],
} as unknown as MapStyle;

/**
 * A fresh copy on every call: MapLibre treats the style object as its own and
 * may change it, so the shared constant stays untouched.
 */
export async function loadMapStyle(): Promise<MapStyle> {
	return JSON.parse(JSON.stringify(MAP_STYLE)) as MapStyle;
}
