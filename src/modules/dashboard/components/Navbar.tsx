import { View, Text, Pressable, StyleSheet } from "react-native";
import { router, usePathname } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import HomeIcon from "./icons/navbarIcons/HomeIcon";
import MapIcon from "./icons/navbarIcons/MapIcon";
import ProfileIcon from "./icons/navbarIcons/ProfileIcon";
/**import { Ionicons } from "@react-native-vector-icons/ionicons";*/

// paths: every route where this tab should count as "active"
const links = [
	{
		label: "Home",
		href: "/",
		paths: ["/", "/typeRoutes", "/routes"],
		Icon: HomeIcon,
	},
	{ label: "Map", href: "/map", paths: ["/map"], Icon: MapIcon },
	{
		label: "Profile",
		href: "/profile",
		paths: ["/profile"],
		Icon: ProfileIcon,
	},
] as const;

export default function Navbar() {
	const pathname = usePathname();
	const insets = useSafeAreaInsets();

	return (
		<View style={[styles.wrapper, { paddingBottom: insets.bottom + 6 }]}>
			<View style={styles.navbar}>
				{links.map((link) => {
					const active = (link.paths as readonly string[]).includes(pathname);

					return (
						<Pressable
							key={link.href}
							style={styles.item}
							onPress={() => {
								if (pathname !== link.href) router.replace(link.href);
							}}
							accessibilityRole="button"
							accessibilityLabel={link.label}
							accessibilityState={{ selected: active }}
						>
							<link.Icon active={active} />
						</Pressable>
					);
				})}
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	wrapper: {
		position: "absolute",
		left: 0,
		right: 0,
		bottom: 0,
		paddingHorizontal: 20,
		backgroundColor: "transparent",
	},
	navbar: {
		height: 52,
		flexDirection: "row",
		backgroundColor: "#fff",
		borderWidth: 1,
		borderColor: "#777",
		borderRadius: 26,
		boxShadow: "0px 2px 6px rgba(0, 0, 0, 0.18)",
	},
	item: { flex: 1, alignItems: "center", justifyContent: "center" },
});
