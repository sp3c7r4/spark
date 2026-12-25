import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "../../theme";
import { Icon } from "./icon";
import type { IconName } from "./icons";
import { Text } from "./text";

export type Badge = "in" | "out" | "failed";

const badgeIcon: Record<Badge, IconName> = {
	in: "arrow-down-left",
	out: "arrow-up-right",
	failed: "x",
};

type Props = {
	/** Letters for a person. */
	initials?: string;
	/** Artwork for a service, used when there are no letters. */
	children?: ReactNode;
	/** The small round mark in the corner: money in, money out, failed. */
	badge?: Badge;
	/** The colour of what the avatar sits on, so the badge ring blends in. */
	ring?: "surface";
};

/* @info - Round 44 point mark used by activity and notification rows. Decorative: the row's text says everything, so it is hidden from screen readers. */
export function Avatar({ initials, children, badge, ring = "surface" }: Props) {
	const { colors } = useTheme();
	return (
		<View
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
			style={[styles.circle, { backgroundColor: colors.surfaceSubtle }]}
		>
			{initials ? (
				<Text size={14} weight={500}>
					{initials}
				</Text>
			) : (
				children
			)}
			{badge ? (
				<View
					style={[
						styles.badge,
						{
							borderColor: colors[ring],
							backgroundColor: badge === "in" ? colors.success : colors.danger,
						},
					]}
				>
					<Icon name={badgeIcon[badge]} size={11} tint="#FFFFFF" />
				</View>
			) : null}
		</View>
	);
}

const styles = StyleSheet.create({
	circle: {
		width: 44,
		height: 44,
		borderRadius: 22,
		alignItems: "center",
		justifyContent: "center",
	},
	badge: {
		position: "absolute",
		right: -4,
		bottom: -3,
		width: 18,
		height: 18,
		borderRadius: 12,
		borderWidth: 2,
		alignItems: "center",
		justifyContent: "center",
	},
});
