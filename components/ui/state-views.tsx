import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useTheme } from "../../theme";
import { Button } from "./button";
import { Text } from "./text";

export function LoadingView() {
	const { colors } = useTheme();
	return (
		<View accessible accessibilityLabel="Loading" style={styles.center}>
			<ActivityIndicator color={colors.text} />
		</View>
	);
}

/* @info - Always says what happened in plain words and offers a way forward. Pass ApiError.userMessage here, never raw server text. */
export function ErrorView({
	message,
	onRetry,
}: {
	message: string;
	onRetry: () => void;
}) {
	return (
		<View style={styles.center}>
			<Text size={18} weight={600} align="center">
				{message}
			</Text>
			<Button label="Try again" variant="secondary" onPress={onRetry} />
		</View>
	);
}

export function EmptyView({ title, note }: { title: string; note?: string }) {
	return (
		<View style={styles.center}>
			<Text size={18} weight={600} align="center">
				{title}
			</Text>
			{note ? (
				<Text color="textMuted" align="center">
					{note}
				</Text>
			) : null}
		</View>
	);
}

const styles = StyleSheet.create({
	center: {
		flex: 1,
		alignItems: "center",
		justifyContent: "center",
		gap: 16,
		padding: 24,
	},
});
