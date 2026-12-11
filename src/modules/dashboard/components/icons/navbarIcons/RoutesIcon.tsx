import HomeSvg from "../navbarIcons/home_button.svg";
import routesSvg from "../navbarIcons/routes_icon.svg";
import routesActiveSvg from "../navbarIcons/routes_active_icon.svg";
type Props = { active?: boolean; size?: number; color?: string };

export default function RoutesIcon({
	active = false,
	size = 32,
	color = "#000",
}: Props) {
	const Svg = active ? routesActiveSvg : routesSvg;
	return <Svg width={size} height={size} color={color} />;
}
