import type { ReactNode } from "react";
import {
	ActivityIndicator,
	KeyboardAvoidingView,
	Platform,
	Pressable,
	StyleSheet,
	Text,
	View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export const YELLOW = "#FFF36D";

export function Screen({
	children,
	background = "#fff",
}: {
	children: ReactNode;
	background?: string;
}) {
	return (
		<SafeAreaView style={[styles.screen, { backgroundColor: background }]}>
			<KeyboardAvoidingView
				style={styles.screen}
				behavior={Platform.OS === "ios" ? "padding" : undefined}
			>
				<View style={styles.content}>{children}</View>
			</KeyboardAvoidingView>
		</SafeAreaView>
	);
}

export function StepLabel({ text }: { text: string }) {
	return <Text style={styles.step}>{text}</Text>;
}

export function PrimaryButton({
	label,
	onPress,
	disabled,
	loading,
}: {
	label: string;
	onPress: () => void;
	disabled?: boolean;
	loading?: boolean;
}) {
	return (
		<Pressable
			onPress={onPress}
			disabled={disabled || loading}
			accessibilityRole="button"
			accessibilityLabel={label}
			style={({ pressed }) => [
				styles.primary,
				(disabled || loading) && styles.disabled,
				pressed && styles.pressed,
			]}
		>
			{loading ? (
				<ActivityIndicator color="#fff" />
			) : (
				<Text style={styles.primaryText}>{label}</Text>
			)}
		</Pressable>
	);
}

export function TextLink({
	label,
	onPress,
}: {
	label: string;
	onPress: () => void;
}) {
	return (
		<Pressable
			onPress={onPress}
			hitSlop={8}
			accessibilityRole="button"
			accessibilityLabel={label}
			style={({ pressed }) => [styles.linkWrap, pressed && styles.pressed]}
		>
			<Text style={styles.link}>{label}</Text>
		</Pressable>
	);
}

export function OptionButton({
	label,
	selected,
	onPress,
}: {
	label: string;
	selected: boolean;
	onPress: () => void;
}) {
	return (
		<Pressable
			onPress={onPress}
			accessibilityRole="button"
			accessibilityState={{ selected }}
			style={({ pressed }) => [
				styles.option,
				selected && styles.optionSelected,
				pressed && styles.pressed,
			]}
		>
			<Text style={styles.optionText}>{label}</Text>
		</Pressable>
	);
}

const styles = StyleSheet.create({
	screen: { flex: 1 },
	content: {
		flex: 1,
		paddingHorizontal: 24,
		paddingTop: 24,
		paddingBottom: 24,
	},
	step: {
		fontFamily: "Poppins_400Regular",
		fontSize: 14,
		color: "#444",
		marginBottom: 12,
	},
	primary: {
		height: 56,
		borderRadius: 28,
		backgroundColor: "#000",
		alignItems: "center",
		justifyContent: "center",
	},
	primaryText: {
		fontFamily: "Poppins_600SemiBold",
		fontSize: 16,
		color: "#fff",
	},
	disabled: { opacity: 0.4 },
	pressed: { opacity: 0.75 },
	linkWrap: { alignSelf: "center", paddingVertical: 10 },
	link: {
		fontFamily: "Poppins_400Regular",
		fontSize: 14,
		color: "#000",
		textDecorationLine: "underline",
		textAlign: "center",
	},
	option: {
		height: 60,
		borderRadius: 30,
		borderWidth: 1.5,
		borderColor: "#000",
		backgroundColor: "#fff",
		alignItems: "center",
		justifyContent: "center",
	},
	optionSelected: { backgroundColor: YELLOW },
	optionText: {
		fontFamily: "Poppins_600SemiBold",
		fontSize: 16,
		color: "#000",
	},
});
