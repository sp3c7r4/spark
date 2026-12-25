import type { ReactElement } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "../../theme";
import { Icon } from "./icon";
import { Text } from "./text";

type Props = {
	checked: boolean;
	onChange: (next: boolean) => void;
	/** Plain text, or a `<Text>` holding inline `<Text>` for emphasis. */
	label: string | ReactElement;
	disabled?: boolean;
};

/* @info - The whole row is the target, 44 points tall, as on the canvas. The label is the accessible name. */
export function Checkbox({ checked, onChange, label, disabled }: Props) {
	const { colors } = useTheme();
	return (
		<Pressable
			accessibilityRole="checkbox"
			accessibilityState={{ checked, disabled: !!disabled }}
			disabled={disabled}
			onPress={() => onChange(!checked)}
			style={styles.row}
		>
			<View
				style={[
					styles.box,
					{ backgroundColor: checked ? colors.text : colors.fillSoft },
				]}
			>
				{checked ? <Icon name="check" size={16} color="background" /> : null}
			</View>
			<View style={styles.label}>
				{typeof label === "string" ? <Text size={14}>{label}</Text> : label}
			</View>
		</Pressable>
	);
}

const styles = StyleSheet.create({
	row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44 },
	box: {
		width: 24,
		height: 24,
		borderRadius: 8,
		alignItems: "center",
		justifyContent: "center",
	},
	label: { flex: 1 },
});
