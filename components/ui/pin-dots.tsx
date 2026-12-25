import { StyleSheet, View } from "react-native";
import { useTheme } from "../../theme";

type Props = { count: number; total?: number };

/* @info - Only the count is shown and announced, never a digit. */
export function PinDots({ count, total = 4 }: Props) {
	const { colors } = useTheme();
	return (
		<View
			accessible
			accessibilityRole="image"
			accessibilityLabel={`${count} of ${total} digits entered`}
			style={[styles.pill, { backgroundColor: colors.surface }]}
		>
			{Array.from({ length: total }, (_, i) => (
				<View
					// biome-ignore lint/suspicious/noArrayIndexKey: fixed-length list, never reordered
					key={i}
					testID={i < count ? "pin-dot-filled" : "pin-dot-empty"}
					style={[
						styles.dot,
						{ backgroundColor: i < count ? colors.text : colors.hairline },
						i < count && { transform: [{ scale: 1.15 }] },
					]}
				/>
			))}
		</View>
	);
}

const styles = StyleSheet.create({
	pill: {
		alignSelf: "flex-start",
		height: 72,
		paddingHorizontal: 32,
		borderRadius: 26,
		flexDirection: "row",
		alignItems: "center",
		gap: 24,
	},
	dot: { width: 14, height: 14, borderRadius: 7 },
});
