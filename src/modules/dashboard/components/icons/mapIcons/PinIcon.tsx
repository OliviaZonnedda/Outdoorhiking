import { YELLOW } from "@/modules/onboarding/components/OnboardingUI";
import { StyleSheet, Text, View } from "react-native";
import PinActiveSvg from "../onboardingIcons/pin_button_active.svg";
import PinSvg from "../onboardingIcons/pin_button_nonactive.svg";

/** De exacte verhoudingen van de twee pin-SVG's. */
const ACTIVE_RATIO = 948 / 499;
const INACTIVE_RATIO = 956 / 499;

type Props = {
	number: string | number;
	active?: boolean;
	/** Breedte in px van de pin. */
	size?: number;
};

export default function PinIcon({
	number,
	active = false,
	size = 22,
}: Props) {
	const Pin = active ? PinActiveSvg : PinSvg;
	const height = size * (active ? ACTIVE_RATIO : INACTIVE_RATIO);

	return (
		<View style={{ width: size, height }}>
			<Pin width={size} height={height} />

			{/* Het nummer staat in het ronde hoofd van de pin. */}
			<View style={[styles.head, { width: size, height: size }]}>
				<Text
					style={[
						styles.number,
						{
							fontSize: size * 0.42,
							color: active ? YELLOW : "#000000",
						},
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
