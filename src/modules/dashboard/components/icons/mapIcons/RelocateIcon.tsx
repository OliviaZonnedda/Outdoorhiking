import { YELLOW } from "@/modules/onboarding/components/OnboardingUI";
import Svg, { Circle, Path } from "react-native-svg";

type Props = { size?: number; active?: boolean };

export default function RelocateIcon({ size = 56, active = false }: Props) {
	const glyph = active ? YELLOW : "#000000";

	return (
		<Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
			<Circle
				cx={16}
				cy={16}
				r={15.25}
				fill={active ? "#000000" : "#ffffff"}
				stroke="#000000"
				strokeWidth={1}
			/>
			<Path
				d="M16 5.5L25.5 26L16 21.2L6.5 26L16 5.5Z"
				fill={glyph}
				stroke={glyph}
				strokeWidth={1.6}
				strokeLinejoin="round"
			/>
		</Svg>
	);
}
