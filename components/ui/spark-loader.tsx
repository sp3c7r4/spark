import { StyleSheet, View } from "react-native";
import { useReduceMotion } from "../../lib/use-reduce-motion";
import { useTheme } from "../../theme";
import { SparkWordmark } from "../spark-wordmark";
import { Text } from "./text";

/* @info - Spark's loading mark: the full wordmark with only the bolt rocking. Still when Reduce Motion is on. */
export function SparkLoader({
	label = "Loading",
	caption,
}: {
	label?: string;
	/** A short line under the mark, for example "Signing you in". */
	caption?: string;
}) {
	const { colors } = useTheme();
	const reduce = useReduceMotion();
	return (
		<View
			accessible
			accessibilityLabel={label}
			accessibilityLiveRegion="polite"
			style={styles.center}
		>
			<SparkWordmark
				width={160}
				animate={false}
				wobble
				still={reduce === true}
				color={colors.text}
				boltColor={colors.accent}
			/>
			{caption ? (
				<Text weight={500} color="textMuted" style={styles.caption}>
					{caption}
				</Text>
			) : null}
		</View>
	);
}

/** Covers the screen below it, so nothing can be tapped while the app waits for the server. */
export function SparkLoadingOverlay(props: {
	label?: string;
	caption?: string;
}) {
	const { colors } = useTheme();
	return (
		<View
			testID="spark-loading"
			style={[
				StyleSheet.absoluteFill,
				styles.overlay,
				{ backgroundColor: colors.background },
			]}
		>
			<SparkLoader {...props} />
		</View>
	);
}

const styles = StyleSheet.create({
	center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 20 },
	overlay: { zIndex: 10 },
	caption: { textAlign: "center" },
});
