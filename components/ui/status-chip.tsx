import { StyleSheet, View } from "react-native";
import { useTheme } from "../../theme";
import { Icon } from "./icon";
import type { IconName } from "./icons";
import { Text } from "./text";

export type Status = "successful" | "pending" | "failed";

const content: Record<
	Status,
	{ label: string; icon: IconName; tone: "success" | "info" | "danger" }
> = {
	successful: { label: "Successful", icon: "check-circle", tone: "success" },
	pending: { label: "Pending", icon: "clock", tone: "info" },
	failed: { label: "Failed", icon: "x-circle", tone: "danger" },
};

/* @info - State is shown by words and an icon as well as colour, so it reads without colour vision. */
export function StatusChip({ status }: { status: Status }) {
	const { colors } = useTheme();
	const c = content[status];
	return (
		<View style={[styles.chip, { backgroundColor: colors.surfaceSubtle }]}>
			<Icon name={c.icon} size={16} color={c.tone} />
			<Text size={14} weight={600}>
				{c.label}
			</Text>
		</View>
	);
}

const styles = StyleSheet.create({
	chip: {
		flexDirection: "row",
		alignItems: "center",
		gap: 6,
		alignSelf: "flex-start",
		paddingHorizontal: 12,
		paddingVertical: 6,
		borderRadius: 999,
	},
});
