import {
	GeoJSONSource,
	ImageSource,
	Layer,
} from "@maplibre/maplibre-react-native";
import { memo, useMemo } from "react";
import type { MapOverlay, SoundworkZone } from "./types";

const ZONES_SOURCE_ID = "follie-zones";
const ZONES_FILL_ID = "follie-zones-fill";
const ZONES_LINE_ID = "follie-zones-line";
const OVERLAY_ID = "follie-map-image";

/** Zone fill strength: enough to see the colour, light enough to read the map. */
const ZONE_FILL_OPACITY = 0.22;
const ZONE_LINE_WIDTH = 2;
const FALLBACK_COLOR = "#3b82f6";

type ZoneLayersProps = {
	zones: SoundworkZone[];
	overlay: MapOverlay | null;
};

/**
 * The client's map image and the zones, each in its own colour.
 *
 * Render it inside <Map> before <UserLocation> and the pins, so it sits on the
 * base map but under the hiker's dot, the track line and the pins. Landmarks
 * and radius circles are never drawn: the hiker only sees the zones.
 */
function ZoneLayers({ zones, overlay }: ZoneLayersProps) {
	const data = useMemo<GeoJSON.FeatureCollection>(
		() => ({
			type: "FeatureCollection",
			features: zones.flatMap((zone) =>
				zone.area
					? [
							{
								type: "Feature" as const,
								id: zone.id,
								geometry: zone.area,
								properties: { color: zone.color },
							},
						]
					: [],
			),
		}),
		[zones],
	);

	return (
		<>
			{/* Always mounted (even when empty) so the layer order stays fixed. */}
			<GeoJSONSource id={ZONES_SOURCE_ID} data={data}>
				<Layer
					id={ZONES_FILL_ID}
					type="fill"
					paint={{
						"fill-color": ["coalesce", ["get", "color"], FALLBACK_COLOR],
						"fill-opacity": ZONE_FILL_OPACITY,
					}}
				/>
				<Layer
					id={ZONES_LINE_ID}
					type="line"
					layout={{ "line-join": "round" }}
					paint={{
						"line-color": ["coalesce", ["get", "color"], FALLBACK_COLOR],
						"line-width": ZONE_LINE_WIDTH,
					}}
				/>
			</GeoJSONSource>

			{overlay && (
				<ImageSource
					key={overlay.id}
					id={OVERLAY_ID}
					url={overlay.image_url}
					coordinates={overlay.coordinates}
				>
					<Layer
						id={`${OVERLAY_ID}-layer`}
						type="raster"
						beforeId={ZONES_FILL_ID}
						paint={{
							"raster-opacity": overlay.opacity,
							"raster-fade-duration": 0,
						}}
					/>
				</ImageSource>
			)}
		</>
	);
}

export default memo(ZoneLayers);
