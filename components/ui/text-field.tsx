import { StyleSheet, TextInput, type TextInputProps, View } from "react-native";
import { useTheme } from "../../theme";
import { Text } from "./text";

type Props = Omit<TextInputProps, "style"> & {
	label: string;
	error?: string;
	hint?: string;
	/** Fixed text before the value, such as +234. It is not part of the value. */
	prefix?: string;
	/** `surface` is the white field used on the soft auth page. */
	fill?: "subtle" | "surface";
};

export function TextField({
	label,
	error,
	hint,
	prefix,
	fill = "subtle",
	testID,
	...input
}: Props) {
	const { colors, font } = useTheme();
	return (
		<View style={styles.wrap}>
			<Text size={14} weight={500} color="textMuted">
				{label}
			</Text>
			<View
				testID={testID ? `${testID}-box` : undefined}
				style={[
					styles.box,
					{
						backgroundColor:
							fill === "surface" ? colors.surface : colors.surfaceSubtle,
						borderColor: error ? colors.danger : "transparent",
					},
				]}
			>
				{prefix ? (
					<Text weight={500} style={styles.prefix}>
						{prefix}
					</Text>
				) : null}
				<TextInput
					{...input}
					testID={testID}
					accessibilityLabel={label}
					aria-invalid={error ? true : undefined}
					placeholderTextColor={colors.textMuted}
					style={[styles.input, { color: colors.text, fontFamily: font(400) }]}
				/>
			</View>
			{error ? (
				<Text size={14} color="danger" accessibilityLiveRegion="polite">
					{error}
				</Text>
			) : hint ? (
				<Text size={14} color="textMuted">
					{hint}
				</Text>
			) : null}
		</View>
	);
}

const styles = StyleSheet.create({
	wrap: { gap: 8 },
	box: {
		height: 56,
		borderRadius: 18,
		borderWidth: 1.5,
		paddingHorizontal: 16,
		flexDirection: "row",
		alignItems: "center",
		gap: 10,
	},
	prefix: { fontSize: 16 },
	input: { flex: 1, minWidth: 0, height: 52, padding: 0, fontSize: 16 },
});
