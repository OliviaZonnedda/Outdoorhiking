import forestTreeImage from "../../../../../assets/map/forest-tree.png";
import forestTrees from "../../../../../assets/map/forest-trees.json";
import water from "../../../../../assets/map/water.json";
import { GeoJSONSource, Images, Layer } from "@maplibre/maplibre-react-native";
import { TREE_ICON_SIZE } from "./mapDesign";
import { COLORS } from "./mapStyle";

const WATER_SOURCE_ID = "park-water";
const WATER_EDGE_LAYER_ID = "park-water-edge";
const WATER_LAYER_ID = "park-water-fill";
const TREES_SOURCE_ID = "forest-trees";
const TREES_LAYER_ID = "forest-trees";
const USER_ROAD_SOURCE_ID = "user-road";
const USER_ROAD_LAYER_ID = "user-road";

const WATER_DATA = water as unknown as GeoJSON.FeatureCollection;
const TREE_DATA = forestTrees as unknown as GeoJSON.FeatureCollection;
const MAP_IMAGES = { "forest-tree": forestTreeImage };

/** Round caps and joins, so every line reads as hand-drawn. */
const ROUND = { "line-cap": "round", "line-join": "round" } as const;

type MapDesignLayersProps = {
	/** The road the hiker stands on, shown in black. Empty when there is none. */
	userRoad: GeoJSON.FeatureCollection;
};

/**
 * The park additions from the map design: the ponds in the park, the trees in
 * the woods, and the road under the hiker. Rendered inside <Map>, before the
 * hiker location and the soundwork pins.
 */
export default function MapDesignLayers({ userRoad }: MapDesignLayersProps) {
	return (
		<>
			{/* Ponds of the park, drawn a little wider than the base map does. */}
			<GeoJSONSource id={WATER_SOURCE_ID} data={WATER_DATA}>
				<Layer
					id={WATER_EDGE_LAYER_ID}
					type="line"
					beforeId="buildings"
					layout={ROUND}
					paint={{
						"line-color": COLORS.water,
						"line-width": [
							"interpolate",
							["linear"],
							["zoom"],
							13,
							3,
							17,
							7,
							20,
							12,
						],
					}}
				/>
				<Layer
					id={WATER_LAYER_ID}
					type="fill"
					beforeId="buildings"
					paint={{
						"fill-color": COLORS.water,
						"fill-outline-color": COLORS.waterEdge,
					}}
				/>
			</GeoJSONSource>

			{/* Trees in the woods, under the water, roads and buildings. */}
			<Images images={MAP_IMAGES} />
			<GeoJSONSource id={TREES_SOURCE_ID} data={TREE_DATA}>
				<Layer
					id={TREES_LAYER_ID}
					type="symbol"
					beforeId="water"
					layout={{
						"icon-image": "forest-tree",
						"icon-size": TREE_ICON_SIZE,
						"icon-allow-overlap": true,
						"icon-ignore-placement": true,
					}}
				/>
			</GeoJSONSource>

			{/* The road under the hiker, in black. */}
			<GeoJSONSource id={USER_ROAD_SOURCE_ID} data={userRoad}>
				<Layer
					id={USER_ROAD_LAYER_ID}
					type="line"
					layout={ROUND}
					paint={{
						"line-color": "#000000",
						"line-width": [
							"interpolate",
							["linear"],
							["zoom"],
							12,
							1.5,
							17,
							4.5,
							20,
							9,
						],
					}}
				/>
			</GeoJSONSource>
		</>
	);
}
