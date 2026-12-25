import { StyleSheet, View } from "react-native";
import { useTheme } from "../../theme";
import { Icon } from "./icon";
import { Text } from "./text";

type Props = { tone?: "danger" | "info" | "success"; message: string };

export function Banner({ tone = "info", message }: Props) {
	const { colors, radius } = useTheme();
	return (
		<View
			accessible
			accessibilityRole="alert"
			style={[
				styles.box,
				{
					borderColor: colors[tone],
					backgroundColor: colors.surfaceSubtle,
					borderRadius: radius.sm,
				},
			]}
		>
			<Icon
				name={
					tone === "success"
						? "check-circle"
						: tone === "danger"
							? "x-circle"
							: "help-circle"
				}
				size={20}
				color={tone}
			/>
			<Text size={14} style={styles.text}>
				{message}
			</Text>
		</View>
	);
}

const styles = StyleSheet.create({
	box: {
		flexDirection: "row",
		alignItems: "center",
		gap: 12,
		padding: 12,
		borderWidth: 1,
	},
	text: { flex: 1 },
});
