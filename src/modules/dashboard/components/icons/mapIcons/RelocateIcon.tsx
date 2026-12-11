import Svg, { Circle, Line } from "react-native-svg";

type Props = { size?: number; active?: boolean };

export default function RelocateIcon({ size = 56, active = false }: Props) {
	const ring = "#000000";
	const glyph = active ? "#E8FB6A" : "#000000";

	return (
		<Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
			<Circle
				cx={16}
				cy={16}
				r={15.25}
				fill={active ? "#000000" : "#ffffff"}
				stroke={ring}
				strokeWidth={1}
			/>
			<Circle cx={16} cy={16} r={6} stroke={glyph} strokeWidth={1.8} />
			<Circle cx={16} cy={16} r={2} fill={glyph} />
			<Line
				x1={16}
				y1={5.5}
				x2={16}
				y2={9.5}
				stroke={glyph}
				strokeWidth={1.8}
				strokeLinecap="round"
			/>
			<Line
				x1={16}
				y1={22.5}
				x2={16}
				y2={26.5}
				stroke={glyph}
				strokeWidth={1.8}
				strokeLinecap="round"
			/>
			<Line
				x1={5.5}
				y1={16}
				x2={9.5}
				y2={16}
				stroke={glyph}
				strokeWidth={1.8}
				strokeLinecap="round"
			/>
			<Line
				x1={22.5}
				y1={16}
				x2={26.5}
				y2={16}
				stroke={glyph}
				strokeWidth={1.8}
				strokeLinecap="round"
			/>
		</Svg>
	);
}
