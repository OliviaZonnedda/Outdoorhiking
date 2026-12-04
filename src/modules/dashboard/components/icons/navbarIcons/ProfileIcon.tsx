import ProfileSvg from "../navbarIcons/profile_button.svg";
import ProfileActiveSvg from "../navbarIcons/profile_active_icon.svg";

type Props = { active?: boolean; color?: string; size?: number };

export default function ProfileIcon({
	active = false,
	color = "#000",
	size = 28,
}: Props) {
	const Svg = active ? ProfileActiveSvg : ProfileSvg;
	return <Svg width={size} height={size} color={color} />;
}
