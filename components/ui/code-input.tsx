import { StyleSheet, TextInput, View } from "react-native";
import { useTheme } from "../../theme";
import { Text } from "./text";

type Props = {
	label: string;
	value: string;
	onChange: (digits: string) => void;
	length?: number;
	disabled?: boolean;
	autoFocus?: boolean;
};

/* @info - One real input sits invisibly over the cells, so paste, autofill and the keyboard all work. The cells are drawing only and are hidden from screen readers, which read the input. */
export function CodeInput({
	label,
	value,
	onChange,
	length = 6,
	disabled,
	autoFocus,
}: Props) {
	const { colors } = useTheme();
	return (
		<View style={styles.wrap}>
			<View
				style={styles.cells}
				importantForAccessibility="no-hide-descendants"
				accessibilityElementsHidden
			>
				{Array.from({ length }, (_, i) => (
					<View
						// biome-ignore lint/suspicious/noArrayIndexKey: fixed-length list, never reordered
						key={i}
						testID={`code-cell-${i}`}
						style={[styles.cell, { backgroundColor: colors.surface }]}
					>
						<Text size={24} weight={500} style={styles.digit}>
							{value[i] ?? ""}
						</Text>
						{i === value.length && !disabled ? (
							<View
								testID="code-caret"
								style={[styles.caret, { backgroundColor: colors.text }]}
							/>
						) : null}
					</View>
				))}
			</View>
			<TextInput
				accessibilityLabel={label}
				value={value}
				onChangeText={(t) => onChange(t.replace(/\D/g, "").slice(0, length))}
				keyboardType="number-pad"
				textContentType="oneTimeCode"
				autoComplete="sms-otp"
				maxLength={length}
				editable={!disabled}
				autoFocus={autoFocus}
				caretHidden
				style={styles.input}
			/>
		</View>
	);
}

const styles = StyleSheet.create({
	wrap: { position: "relative" },
	cells: { flexDirection: "row", gap: 8 },
	cell: {
		flex: 1,
		height: 60,
		borderRadius: 18,
		alignItems: "center",
		justifyContent: "center",
		flexDirection: "row",
	},
	digit: { letterSpacing: -0.48 },
	caret: { width: 2, height: 26, borderRadius: 1 },
	input: {
		position: "absolute",
		top: 0,
		left: 0,
		right: 0,
		bottom: 0,
		opacity: 0,
	},
});
