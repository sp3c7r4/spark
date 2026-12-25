import { StyleSheet, View } from "react-native";
import { useTheme } from "../../theme";

type Props = {
	count: number;
	total?: number;
	/** `subtle` is for a white sheet, where the surface colour would not show. */
	tone?: "surface" | "subtle";
	/** Centre the pill in its row instead of starting it at the left. */
	center?: boolean;
};

/* @info - Only the count is shown and announced, never a digit. */
export function PinDots({ count, total = 4, tone = "surface", center }: Props) {
	const { colors, scheme } = useTheme();
	/* @info - On the raised dark pill the usual empty dot colour is almost the same shade, so a lighter one is used. */
	const empty =
		tone === "subtle" && scheme === "dark" ? colors.textMuted : colors.hairline;
	return (
		<View
			accessible
			accessibilityRole="image"
			accessibilityLabel={`${count} of ${total} digits entered`}
			style={[
				styles.pill,
				{
					backgroundColor:
						tone === "subtle" ? colors.surfaceSubtle : colors.surface,
				},
				center && { alignSelf: "center" },
			]}
		>
			{Array.from({ length: total }, (_, i) => (
				<View
					// biome-ignore lint/suspicious/noArrayIndexKey: fixed-length list, never reordered
					key={i}
					testID={i < count ? "pin-dot-filled" : "pin-dot-empty"}
					style={[
						styles.dot,
						{ backgroundColor: i < count ? colors.text : empty },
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
