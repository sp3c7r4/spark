import { StyleSheet, View } from "react-native";
import { Text } from "./text";

/* @info - The big heading and one line under it, as on every sign-up board. The heading is announced as a header. */
export function ScreenTitle({
	title,
	subtitle,
}: {
	title: string;
	subtitle?: string;
}) {
	return (
		<View style={styles.wrap}>
			<Text
				size={28}
				weight={500}
				accessibilityRole="header"
				style={styles.title}
			>
				{title}
			</Text>
			{subtitle ? (
				<Text color="textMuted" style={styles.subtitle}>
					{subtitle}
				</Text>
			) : null}
		</View>
	);
}

const styles = StyleSheet.create({
	wrap: { marginTop: 12, gap: 8 },
	title: { lineHeight: 36, letterSpacing: -0.56 },
	subtitle: { lineHeight: 24 },
});
