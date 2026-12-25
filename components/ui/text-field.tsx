import { StyleSheet, TextInput, type TextInputProps, View } from "react-native";
import { useTheme } from "../../theme";
import { Text } from "./text";

type Props = Omit<TextInputProps, "style"> & {
	label: string;
	error?: string;
	hint?: string;
};

export function TextField({ label, error, hint, ...input }: Props) {
	const { colors, font } = useTheme();
	return (
		<View style={styles.wrap}>
			<Text size={14} weight={500} color="textMuted">
				{label}
			</Text>
			<TextInput
				{...input}
				accessibilityLabel={label}
				aria-invalid={error ? true : undefined}
				placeholderTextColor={colors.textMuted}
				style={[
					styles.input,
					{
						backgroundColor: colors.surfaceSubtle,
						color: colors.text,
						borderRadius: 18,
						borderColor: error ? colors.danger : "transparent",
						fontFamily: font(400),
					},
				]}
			/>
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
	input: { height: 56, paddingHorizontal: 16, fontSize: 16, borderWidth: 1.5 },
});
