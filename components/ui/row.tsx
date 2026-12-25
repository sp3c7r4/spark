import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "../../theme";
import { Icon } from "./icon";
import type { IconName } from "./icons";
import { Text } from "./text";

type Props = {
	title: string;
	subtitle?: string;
	icon?: IconName;
	trailing?: ReactNode;
	onPress?: () => void;
};

export function Row({ title, subtitle, icon, trailing, onPress }: Props) {
	const { colors } = useTheme();
	const content = (
		<>
			{icon ? <Icon name={icon} size={20} /> : null}
			<View style={styles.text}>
				<Text weight={500}>{title}</Text>
				{subtitle ? (
					<Text size={14} color="textMuted">
						{subtitle}
					</Text>
				) : null}
			</View>
			{typeof trailing === "string" ? (
				<Text color="textMuted">{trailing}</Text>
			) : (
				trailing
			)}
			{onPress ? (
				<Icon name="chevron-right" size={16} color="textMuted" />
			) : null}
		</>
	);
	const style = [styles.row, { borderBottomColor: colors.hairline }];
	if (!onPress) return <View style={style}>{content}</View>;
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
			onPress={onPress}
			style={({ pressed }) => [
				style,
				pressed && { backgroundColor: colors.surfaceSubtle },
			]}
		>
			{content}
		</Pressable>
	);
}

const styles = StyleSheet.create({
	row: {
		minHeight: 64,
		flexDirection: "row",
		alignItems: "center",
		gap: 12,
		paddingVertical: 10,
		borderBottomWidth: StyleSheet.hairlineWidth,
	},
	text: { flex: 1 },
});
