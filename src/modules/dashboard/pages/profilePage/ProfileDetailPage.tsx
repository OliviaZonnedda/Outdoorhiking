import { router } from "expo-router";
import { useState } from "react";
import {
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { YELLOW } from "@/modules/onboarding/components/OnboardingUI";

type Soundwork = {
	id: string;
	number: string;
	title: string;
	artist: string;
	description: string;
};

/**
 * Voorbeelddata voor de klantdemo: de geluidswerken die bij één afgeronde
 * route horen.
 * TODO (collega): vervang deze lijst door de echte geluidswerken van de
 * gekozen route uit Supabase (track_soundworks + soundworks).
 */
const EXAMPLE_SOUNDWORKS: Soundwork[] = [
	{
		id: "14",
		number: "14",
		title: "Werktitel",
		artist: "Artiest",
		description:
			"Dit is een leuke beschrijving van een geluidswerk dat je bezocht hebt. Oh wauw, wat een prachtig geluidswerk, gemaakt door een van de bekendste artiesten in Vlaanderen, Cheryl Aitchedji. Ze was geïnspireerd door de bomen in Den Brandt.",
	},
	{
		id: "15",
		number: "14",
		title: "Werktitel",
		artist: "Artiest",
		description: "",
	},
	{
		id: "16",
		number: "14",
		title: "Werktitel",
		artist: "Artiest",
		description: "",
	},
	{
		id: "17",
		number: "14",
		title: "Werktitel",
		artist: "Artiest",
		description: "",
	},
];

function CloseIcon() {
	return (
		<Svg width={14} height={14} viewBox="0 0 14 14" fill="none">
			<Path
				d="M2 2l10 10M12 2L2 12"
				stroke="#fff"
				strokeWidth={1.8}
				strokeLinecap="round"
			/>
		</Svg>
	);
}

function ChevronIcon({ open }: { open: boolean }) {
	return (
		<Svg width={10} height={6} viewBox="0 0 10 6" fill="none">
			<Path
				d={open ? "M0 5l5-5 5 5z" : "M0 1l5 5 5-5z"}
				fill="#000"
			/>
		</Svg>
	);
}

export default function ProfileDetailPage() {
	const insets = useSafeAreaInsets();
	const [expandedId, setExpandedId] = useState<string | null>(
		EXAMPLE_SOUNDWORKS[0].id,
	);

	const toggle = (id: string) => {
		setExpandedId((current) => (current === id ? null : id));
	};

	return (
		<View style={styles.screen}>
			<View style={{ height: insets.top + 46 }} />

			<View style={styles.sheet}>
				<ScrollView
					contentContainerStyle={[
						styles.sheetContent,
						{ paddingBottom: insets.bottom + 24 },
					]}
					showsVerticalScrollIndicator={false}
				>
					<View style={styles.topRow}>
						<Pressable
							hitSlop={10}
							accessibilityRole="button"
							accessibilityLabel="Sluiten"
							style={({ pressed }) => [
								styles.closeButton,
								pressed && styles.pressed,
							]}
							onPress={() => router.back()}
						>
							<CloseIcon />
						</Pressable>
					</View>

					{/* TODO (collega): toon hier de datum van de gekozen afgeronde route. */}
					<Text style={styles.date}>17/12/2026</Text>

					<View style={styles.list}>
						{EXAMPLE_SOUNDWORKS.map((item) => {
							const open = expandedId === item.id;

							return (
								<Pressable
									key={item.id}
									accessibilityRole="button"
									accessibilityState={{ expanded: open }}
									accessibilityLabel={`${item.number}. ${item.title}, ${item.artist}`}
									style={({ pressed }) => pressed && styles.pressed}
									onPress={() => toggle(item.id)}
								>
									<View style={styles.itemHeader}>
										<View style={styles.itemHeaderText}>
											<Text style={styles.itemTitle}>
												{item.number}. {item.title}
											</Text>
											<Text style={styles.itemArtist}>{item.artist}</Text>
										</View>
										<ChevronIcon open={open} />
									</View>

									{open && (
										<Text style={styles.itemDescription}>
											{item.description}
										</Text>
									)}
								</Pressable>
							);
						})}
					</View>
				</ScrollView>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	screen: { flex: 1, backgroundColor: YELLOW },
	sheet: {
		flex: 1,
		backgroundColor: "#fff",
		borderTopLeftRadius: 34,
		borderTopRightRadius: 34,
		overflow: "hidden",
	},
	sheetContent: {
		paddingHorizontal: 24,
		paddingTop: 18,
	},
	pressed: { opacity: 0.75 },
	topRow: {
		flexDirection: "row",
		justifyContent: "flex-end",
	},
	closeButton: {
		width: 36,
		height: 36,
		borderRadius: 18,
		backgroundColor: "#000",
		alignItems: "center",
		justifyContent: "center",
	},
	date: {
		marginTop: 14,
		fontFamily: "Poppins_400Regular",
		fontSize: 21,
		lineHeight: 28,
		color: "#000",
	},
	list: {
		marginTop: 28,
		gap: 26,
	},
	itemHeader: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		gap: 12,
	},
	itemHeaderText: { flex: 1 },
	itemTitle: {
		fontFamily: "Poppins_600SemiBold",
		fontSize: 13,
		lineHeight: 18,
		color: "#000",
	},
	itemArtist: {
		marginTop: 1,
		fontFamily: "Poppins_400Regular",
		fontSize: 10,
		lineHeight: 14,
		color: "#000",
	},
	itemDescription: {
		marginTop: 10,
		fontFamily: "Poppins_400Regular",
		fontSize: 11,
		lineHeight: 16,
		color: "#000",
	},
});
