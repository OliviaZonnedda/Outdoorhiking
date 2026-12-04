import MapSvg from "../navbarIcons/map_button.svg";
import MapActiveSvg from "../navbarIcons/map_active_icon.svg";

type Props = { active?: boolean; size?: number; color?: string };

export default function MapIcon({
	active = false,
	size = 27,
	color = "#000",
}: Props) {
	const Svg = active ? MapActiveSvg : MapSvg;
	return <Svg width={size} height={size} color={color} />;
}
