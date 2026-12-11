import Svg, { Circle, Path, Rect } from "react-native-svg";

type Props = { size?: number; color?: string };

export default function StatueIcon({ size = 32, color = "#000000" }: Props) {
	return (
		<Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
			<Circle
				cx={24}
				cy={12}
				r={6.5}
				stroke={color}
				strokeWidth={2}
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
			<Path
				d="M12 34C12 26 17 22 24 22C31 22 36 26 36 34Z"
				stroke={color}
				strokeWidth={2}
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
			<Rect
				x={10}
				y={36}
				width={28}
				height={5}
				rx={1.5}
				stroke={color}
				strokeWidth={2}
				strokeLinejoin="round"
			/>
			<Rect
				x={14}
				y={41}
				width={20}
				height={4}
				rx={1.5}
				stroke={color}
				strokeWidth={2}
				strokeLinejoin="round"
			/>
		</Svg>
	);
}
