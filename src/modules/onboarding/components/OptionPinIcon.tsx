import PinSvg from "../../dashboard/components/icons/onboardingIcons/pin_button_nonactive.svg";
import PinActiveSvg from "../../dashboard/components/icons/onboardingIcons/pin_button_active.svg";

type Props = { active?: boolean; height?: number };

export default function OptionPinIcon({ active = false, height = 30 }: Props) {
	const Pin = active ? PinActiveSvg : PinSvg;
	return <Pin width={height * 0.6} height={height} />;
}
