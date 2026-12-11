import { StyleSheet, Text, View } from "react-native";
import { COLORS } from "./mapStyle";

const EDGE_BUBBLE_SIZE = 34;
const EDGE_POINTER_SIZE = 10;

type EdgeBubbleProps = {
	label: string | number;
	/** Screen position of the bubble's centre. */
	x: number;
	y: number;
	/** Rotation in degrees, so the point turns to the soundwork. */
	angle: number;
	active?: boolean;
};

export default function EdgeBubble({
	label,
	x,
	y,
	angle,
	active = false,
}: EdgeBubbleProps) {
	const fill = active ? COLORS.pinActive : COLORS.pinGrey;

	const radius = EDGE_BUBBLE_SIZE / 2;
	const rad = (angle * Math.PI) / 180;
	// Angle 0 points down; the point turns with the bubble.
	const offsetX = -Math.sin(rad) * radius;
	const offsetY = Math.cos(rad) * radius;

	return (
		<View
			pointerEvents="none"
			style={[styles.layer, { left: x - radius, top: y - radius }]}
		>
			<View
				style={[
					styles.pointer,
					{
						backgroundColor: fill,
						left: radius - EDGE_POINTER_SIZE / 2 + offsetX,
						top: radius - EDGE_POINTER_SIZE / 2 + offsetY,
						transform: [{ rotate: `${angle + 45}deg` }],
					},
				]}
			/>

			<View style={[styles.bubble, { backgroundColor: fill }]}>
				<Text style={styles.label}>{label}</Text>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	layer: {
		position: "absolute",
		width: EDGE_BUBBLE_SIZE,
		height: EDGE_BUBBLE_SIZE,
	},
	pointer: {
		position: "absolute",
		width: EDGE_POINTER_SIZE,
		height: EDGE_POINTER_SIZE,
	},
	bubble: {
		position: "absolute",
		top: 0,
		left: 0,
		right: 0,
		bottom: 0,
		borderRadius: EDGE_BUBBLE_SIZE / 2,
		alignItems: "center",
		justifyContent: "center",
	},
	label: { fontSize: 13, fontWeight: "700", color: "#ffffff" },
});
