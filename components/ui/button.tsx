import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "../../theme";
import { Icon } from "./icon";
import type { IconName } from "./icons";
import { Text } from "./text";

type Props = {
	label: string;
	onPress: () => void;
	variant?: "primary" | "accent" | "secondary" | "danger";
	disabled?: boolean;
	/** While loading the button shows a spinner and ignores taps, so a payment cannot be sent twice. */
	loading?: boolean;
	icon?: IconName;
};

export function Button({
	label,
	onPress,
	variant = "primary",
	disabled,
	loading,
	icon,
}: Props) {
	const { colors, radius } = useTheme();
	const off = disabled || loading;
	const look = {
		primary: { bg: colors.text, fg: colors.background, border: colors.text },
		accent: { bg: colors.accent, fg: colors.onAccent, border: colors.accent },
		secondary: { bg: "transparent", fg: colors.text, border: colors.hairline },
		danger: { bg: colors.danger, fg: "#FFFFFF", border: colors.danger },
	}[variant];
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={label}
			accessibilityState={{ disabled: !!off, busy: !!loading }}
			disabled={off}
			onPress={onPress}
			style={({ pressed }) => [
				styles.base,
				{
					backgroundColor: look.bg,
					borderColor: look.border,
					borderRadius: radius.lg,
					opacity: disabled ? 0.4 : pressed ? 0.85 : 1,
				},
			]}
		>
			{loading ? (
				<ActivityIndicator color={look.fg} />
			) : (
				<View style={styles.row}>
					{icon ? <Icon name={icon} size={20} /> : null}
					<Text weight={600} style={{ color: look.fg }}>
						{label}
					</Text>
				</View>
			)}
		</Pressable>
	);
}

const styles = StyleSheet.create({
	base: {
		minHeight: 56,
		alignItems: "center",
		justifyContent: "center",
		borderWidth: 1,
		paddingHorizontal: 20,
	},
	row: { flexDirection: "row", alignItems: "center", gap: 8 },
});
