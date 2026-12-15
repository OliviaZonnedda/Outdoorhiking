import { StyleSheet, View } from "react-native";

type Props = { step: number; total?: number };

export default function ProgressDots({ step, total = 3 }: Props) {
	return (
		<View
			style={styles.row}
			accessibilityRole="progressbar"
			accessibilityLabel={`Stap ${step} van ${total}`}
		>
			{Array.from({ length: total }, (_, index) => (
				<View
					key={index}
					style={[styles.dot, index + 1 === step && styles.active]}
				/>
			))}
		</View>
	);
}

const styles = StyleSheet.create({
	row: { flexDirection: "row", alignItems: "center", gap: 6 },
	dot: {
		width: 6,
		height: 6,
		borderRadius: 3,
		backgroundColor: "#D9D9D9",
	},
	active: { width: 20, backgroundColor: "#000" },
});
