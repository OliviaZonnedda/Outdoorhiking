import { StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { COLORS } from "../../../pages/mapPage/mapStyle";

/** The pin is drawn in a 32 x 53 box; the tip is the bottom centre. */
const RATIO = 53 / 32;
const ACTIVE_SCALE = 1.15;

type Props = {
	number: string | number;
	active?: boolean;
	/** Width in px of the normal pin. */
	size?: number;
};

export default function PinIcon({ number, active = false, size = 32 }: Props) {
	const width = active ? size * ACTIVE_SCALE : size;
	const height = width * RATIO;
	const fill = active ? COLORS.pinActive : COLORS.pinGrey;

	return (
		<View style={{ width, height }}>
			<Svg width={width} height={height} viewBox="0 0 32 53" fill="none">
				<Path
					d="M16 1.5C7.99 1.5 1.5 7.99 1.5 16C1.5 27.5 16 51.5 16 51.5C16 51.5 30.5 27.5 30.5 16C30.5 7.99 24.01 1.5 16 1.5Z"
					fill={fill}
					stroke="#ffffff"
					strokeWidth={2}
					strokeLinejoin="round"
				/>
			</Svg>

			<View style={[styles.head, { width, height: width }]}>
				<Text
					style={[
						styles.number,
						{ fontSize: width * 0.42, color: active ? "#E8FB6A" : "#ffffff" },
					]}
				>
					{number}
				</Text>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	head: {
		position: "absolute",
		top: 0,
		left: 0,
		alignItems: "center",
		justifyContent: "center",
	},
	number: { fontFamily: "Poppins_600SemiBold" },
});
