import bridgeImage from "../../../../../assets/map/bridge.webp";
import follieImage from "../../../../../assets/map/follie.webp";
import monumentImage from "../../../../../assets/map/monument-icon.webp";
import restoImage from "../../../../../assets/map/resto-icon.png";
import { Marker } from "@maplibre/maplibre-react-native";
import { Image } from "expo-image";
import { View } from "react-native";
import Svg, { Path } from "react-native-svg";
import {
	BRIDGES,
	CASTLE_COORDS,
	ENTRANCES,
	FOLLIE_COORDS,
	MONUMENTS,
	RESTO,
	iconSizeAtZoom,
	metersPerPixel,
} from "./mapDesign";

/** Height / width of each image, so the icon keeps its shape. */
const FOLLIE_RATIO = 37 / 53;
const BRIDGE_RATIO = 395 / 943;
const MONUMENT_RATIO = 798 / 317;
const RESTO_RATIO = 209 / 513;

const ENTRANCE_PATH =
	"M7 15V19a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2H9a2 2 0 0 0-2 2v4M2 12h11M9 8l4 4-4 4";

function CastleIcon({ size }: { size: number }) {
	return (
		<Svg width={size} height={size} viewBox="0 0 24 24">
			<Path
				d="M3 21V7h3v2h2V7h2v2h4V7h2v2h2V7h3v14z"
				fill="#ffffff"
				stroke="#555555"
				strokeWidth={1.4}
				strokeLinejoin="round"
			/>
			<Path
				d="M10 21v-5a2 2 0 0 1 4 0v5"
				fill="#ffffff"
				stroke="#555555"
				strokeWidth={1.4}
				strokeLinejoin="round"
			/>
		</Svg>
	);
}

function EntranceIcon({ size }: { size: number }) {
	return (
		<Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
			<Path
				d={ENTRANCE_PATH}
				stroke="#ffffff"
				strokeWidth={4.2}
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
			<Path
				d={ENTRANCE_PATH}
				stroke="#555555"
				strokeWidth={1.8}
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
		</Svg>
	);
}

/**
 * Landmarks of the park (castle, follie house, bridges, monuments, restaurants
 * and entrances) plus the arrow. Their size follows the map zoom.
 */
export default function MapLandmarks({ zoom }: { zoom: number }) {
	const castleSize = iconSizeAtZoom(32, 22, 44, zoom);
	const follieWidth = iconSizeAtZoom(46, 26, 58, zoom);
	const monumentHeight = iconSizeAtZoom(46, 26, 60, zoom);
	const restoWidth = iconSizeAtZoom(34, 22, 46, zoom);
	const entranceSize = iconSizeAtZoom(22, 16, 30, zoom);

	return (
		<>
			<Marker lngLat={CASTLE_COORDS}>
				<View pointerEvents="none">
					<CastleIcon size={castleSize} />
				</View>
			</Marker>

			<Marker lngLat={FOLLIE_COORDS}>
				<View pointerEvents="none">
					<Image
						source={follieImage}
						style={{
							width: follieWidth,
							height: follieWidth * FOLLIE_RATIO,
						}}
						contentFit="contain"
					/>
				</View>
			</Marker>

			{BRIDGES.map((bridge) => {
				// A bridge is as wide as the water it crosses.
				const width = Math.min(
					140,
					Math.max(
						14,
						bridge.spanM / metersPerPixel(bridge.coords[1], zoom),
					),
				);
				return (
					<Marker
						key={`bridge-${bridge.coords[0]}-${bridge.coords[1]}`}
						lngLat={bridge.coords}
					>
						<View pointerEvents="none">
							<Image
								source={bridgeImage}
								style={{
									width,
									height: width * BRIDGE_RATIO,
								}}
								contentFit="contain"
							/>
						</View>
					</Marker>
				);
			})}

			{MONUMENTS.map((coords) => (
				<Marker
					key={`monument-${coords[0]}-${coords[1]}`}
					lngLat={coords}
				>
					<View pointerEvents="none">
						<Image
							source={monumentImage}
							style={{
								width: monumentHeight / MONUMENT_RATIO,
								height: monumentHeight,
							}}
							contentFit="contain"
						/>
					</View>
				</Marker>
			))}

			{RESTO.map((coords) => (
				<Marker key={`resto-${coords[0]}-${coords[1]}`} lngLat={coords}>
					<View pointerEvents="none">
						<Image
							source={restoImage}
							style={{
								width: restoWidth,
								height: restoWidth * RESTO_RATIO,
							}}
							contentFit="contain"
						/>
					</View>
				</Marker>
			))}

			{ENTRANCES.map((entrance) => (
				<Marker
					key={entrance.name}
					lngLat={entrance.coords}
				>
					<View
						pointerEvents="none"
						accessibilityLabel={entrance.name}
					>
						<EntranceIcon size={entranceSize} />
					</View>
				</Marker>
			))}
		</>
	);
}
