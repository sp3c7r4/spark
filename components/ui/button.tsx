import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "../../theme";
import { Icon } from "./icon";
import type { IconName } from "./icons";
import { Text } from "./text";

type Props = {
	label: string;
	onPress: () => void;
	variant?: "primary" | "accent" | "soft" | "secondary" | "ghost" | "danger";
	disabled?: boolean;
	/** While loading the button shows a spinner and ignores taps, so a payment cannot be sent twice. */
	loading?: boolean;
	icon?: IconName;
	/** A shorter button (44) for dense cards, such as the chat. */
	compact?: boolean;
};

export function Button({
	label,
	onPress,
	variant = "primary",
	disabled,
	loading,
	icon,
	compact,
}: Props) {
	const { colors, radius } = useTheme();
	const off = disabled || loading;
	const faded = disabled && (variant === "primary" || variant === "accent");
	const look = faded
		? { bg: colors.fillSoft, fg: colors.textMuted, border: colors.fillSoft }
		: {
				primary: {
					bg: colors.text,
					fg: colors.background,
					border: colors.text,
				},
				accent: {
					bg: colors.accent,
					fg: colors.onAccent,
					border: colors.accent,
				},
				soft: { bg: colors.fillSoft, fg: colors.text, border: colors.fillSoft },
				secondary: {
					bg: "transparent",
					fg: colors.text,
					border: colors.hairline,
				},
				ghost: { bg: "transparent", fg: colors.text, border: "transparent" },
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
				compact && styles.compact,
				{
					backgroundColor: look.bg,
					borderColor: look.border,
					borderRadius: radius.lg,
					opacity: disabled && !faded ? 0.4 : 1,
				},
				!off && pressed && { transform: [{ scale: 0.96 }] },
			]}
		>
			{loading ? (
				<ActivityIndicator color={look.fg} />
			) : (
				<View style={styles.row}>
					{icon ? <Icon name={icon} size={20} /> : null}
					<Text weight={500} style={{ color: look.fg }}>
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
	compact: { minHeight: 44, paddingHorizontal: 16 },
	row: { flexDirection: "row", alignItems: "center", gap: 8 },
});
