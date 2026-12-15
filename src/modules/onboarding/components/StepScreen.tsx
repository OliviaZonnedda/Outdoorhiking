import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import ProgressDots from "./ProgressDots";

type Props = {
	step: number;
	onSkip?: () => void;
	children: ReactNode;
};

export default function StepScreen({ step, onSkip, children }: Props) {
	return (
		<SafeAreaView style={styles.screen}>
			<View style={styles.header}>
				<View style={styles.side} />
				<ProgressDots step={step} />
				<View style={[styles.side, styles.sideRight]}>
					{onSkip && (
						<Pressable
							onPress={onSkip}
							hitSlop={10}
							accessibilityRole="button"
							accessibilityLabel="Overslaan"
						>
							<Text style={styles.skip}>Overslaan</Text>
						</Pressable>
					)}
				</View>
			</View>

			<View style={styles.content}>{children}</View>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	screen: { flex: 1, backgroundColor: "#fff" },
	header: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		paddingHorizontal: 24,
		height: 44,
		marginTop: 24,
	},
	side: { width: 96 },
	sideRight: { alignItems: "flex-end" },
	skip: {
		fontFamily: "Poppins_400Regular",
		fontSize: 16,
		color: "#000",
		textDecorationLine: "underline",
	},
	content: {
		flex: 1,
		paddingHorizontal: 24,
		paddingTop: 40,
		paddingBottom: 24,
	},
});
