import HomeSvg from "../navbarIcons/home_button.svg";
import HomeActiveSvg from "../navbarIcons/home_active_icon.svg";

type Props = { active?: boolean; size?: number; color?: string };

export default function HomeIcon({
	active = false,
	size = 25,
	color = "#000",
}: Props) {
	const Svg = active ? HomeActiveSvg : HomeSvg;
	return <Svg width={size} height={size} color={color} />;
}
