import type { FC, ReactNode } from "react";
import {
	Pressable,
	StyleSheet,
	Text,
	useWindowDimensions,
	View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path, type SvgProps } from "react-native-svg";
import ProgressDots from "./ProgressDots";

type Props = {
	step: number;
	/** De doorlopende lijn van deze pagina, als SVG-component. */
	line?: FC<SvgProps>;
	/** Deel van de schermhoogte waar de lijn begint. */
	lineTop?: number;
	/** Breedte van de lijn als verhouding tot de schermbreedte. */
	lineWidth?: number;
	/** Hoogte/breedte-verhouding (viewBox) van de lijn-SVG. */
	lineAspect?: number;
	onSkip?: () => void;
	onBack?: () => void;
	children: ReactNode;
};

function BackArrow() {
	return (
		<Svg width={16} height={16} viewBox="0 0 16 16" fill="none">
			<Path
				d="M14 8H2M7 3L2 8l5 5"
				stroke="#000"
				strokeWidth={1.5}
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
		</Svg>
	);
}

export default function StepScreen({
	step,
	line: Line,
	lineTop,
	lineWidth,
	lineAspect,
	onSkip,
	onBack,
	children,
}: Props) {
	const { width, height } = useWindowDimensions();
	const lineWidthPx =
		Line && lineWidth !== undefined ? width * lineWidth : null;
	const lineHeightPx =
		lineWidthPx !== null && lineAspect !== undefined
			? lineWidthPx * lineAspect
			: null;

	return (
		<View style={styles.screen}>
			{Line &&
				(lineTop !== undefined &&
				lineWidthPx !== null &&
				lineHeightPx !== null ? (
					<View
						style={[styles.lineWrap, { top: height * lineTop }]}
						pointerEvents="none"
					>
						<Line width={lineWidthPx} height={lineHeightPx} />
					</View>
				) : (
					<View style={StyleSheet.absoluteFill} pointerEvents="none">
						<Line
							width={width}
							height={height}
							preserveAspectRatio="xMidYMid slice"
						/>
					</View>
				))}

			<SafeAreaView style={styles.safe}>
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
						{onBack && (
							<Pressable
								onPress={onBack}
								hitSlop={10}
								accessibilityRole="button"
								accessibilityLabel="Terug"
								style={styles.back}
							>
								<BackArrow />
								<Text style={styles.backText}>Terug</Text>
							</Pressable>
						)}
					</View>
				</View>

				<View style={styles.content}>{children}</View>
			</SafeAreaView>
		</View>
	);
}

const styles = StyleSheet.create({
	screen: { flex: 1, backgroundColor: "#fff" },
	safe: { flex: 1 },
	lineWrap: { position: "absolute", left: 0, right: 0 },
	header: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		paddingHorizontal: 26,
		height: 44,
		marginTop: 24,
	},
	side: { width: 100 },
	sideRight: { alignItems: "flex-end" },
	skip: {
		fontFamily: "Poppins_400Regular",
		fontSize: 16,
		color: "#000",
		textDecorationLine: "underline",
	},
	back: { flexDirection: "row", alignItems: "center", gap: 8 },
	backText: { fontFamily: "Poppins_400Regular", fontSize: 16, color: "#000" },
	content: {
		flex: 1,
		paddingHorizontal: 26,
		paddingTop: 40,
		paddingBottom: 24,
	},
});
