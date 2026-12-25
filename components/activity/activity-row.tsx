import { Pressable, StyleSheet, View } from "react-native";
import { initials } from "../../lib/date";
import { formatKobo, formatSignedKobo } from "../../lib/money";
import type { ActivityItem } from "../../services/api/types";
import { useTheme } from "../../theme";
import { Avatar, type Badge } from "../ui/avatar";
import { Icon } from "../ui/icon";
import { Text } from "../ui/text";

/* @info - The sentence the board shows, with the name in medium weight. */
export function sentence(item: ActivityItem) {
	switch (item.kind) {
		case "received":
			return { before: "", name: item.name, after: " sent you" };
		case "sent":
			return { before: "You sent ", name: item.name, after: "" };
		case "electricity":
			return { before: "You paid ", name: item.name, after: "" };
		default:
			return { before: "You bought ", name: item.name, after: "" };
	}
}

export function badgeFor(item: ActivityItem): Badge | undefined {
	if (item.status === "failed") return "failed";
	if (item.kind === "received") return "in";
	return item.kind === "sent" ? "out" : undefined;
}

type Props = { item: ActivityItem; hidden: boolean; onPress: () => void };

/* @info - The round mark shared by the list rows and the detail header: initials for a person, an icon for a service, and the in, out or failed badge. */
export function ActivityMark({ item }: { item: ActivityItem }) {
	const person = item.kind === "received" || item.kind === "sent";
	return (
		<Avatar
			initials={person ? initials(item.name) : undefined}
			badge={badgeFor(item)}
		>
			{person ? null : (
				<Icon name={item.kind === "electricity" ? "bolt" : "phone"} size={20} />
			)}
		</Avatar>
	);
}

export function ActivityRow({ item, hidden, onPress }: Props) {
	const { colors } = useTheme();
	const s = sentence(item);
	const label = `${s.before}${s.name}${s.after}`;
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={
				hidden
					? `${label}${item.status === "successful" ? "" : `, ${item.status}`}`
					: `${label}, ${formatSignedKobo(item.amountKobo, true)}${item.status === "successful" ? "" : `, ${item.status}`}`
			}
			onPress={onPress}
			style={styles.row}
		>
			<ActivityMark item={item} />
			<View style={styles.middle}>
				<Text size={14} numberOfLines={1}>
					{s.before}
					<Text size={14} weight={500}>
						{s.name}
					</Text>
					{s.after}
				</Text>
				<View style={styles.noteLine}>
					{item.status === "successful" ? null : (
						<View
							style={[
								styles.chip,
								{
									backgroundColor:
										item.status === "pending" ? colors.accent : colors.danger,
								},
							]}
						>
							<Text
								size={12}
								weight={500}
								style={{
									fontSize: 10,
									lineHeight: 14,
									color:
										item.status === "pending" ? colors.onAccent : "#FFFFFF",
								}}
							>
								{item.status === "pending" ? "Pending" : "Failed"}
							</Text>
						</View>
					)}
					{item.note ? (
						<Text
							size={12}
							color="textMuted"
							numberOfLines={1}
							style={styles.note}
						>
							{item.note}
						</Text>
					) : null}
				</View>
			</View>
			{hidden ? (
				<Text size={14} weight={500}>
					••••
				</Text>
			) : (
				<View style={styles.amounts}>
					<Text size={14} weight={500}>
						{formatSignedKobo(item.amountKobo, true)}
					</Text>
					<Text size={12} color="textMuted">
						{formatKobo(item.balanceAfterKobo, true)}
					</Text>
				</View>
			)}
		</Pressable>
	);
}

const styles = StyleSheet.create({
	row: {
		flexDirection: "row",
		alignItems: "center",
		gap: 14,
		paddingVertical: 10,
		minHeight: 64,
	},
	middle: { flex: 1, minWidth: 0, gap: 2 },
	noteLine: { flexDirection: "row", alignItems: "center", gap: 6 },
	note: { flexShrink: 1 },
	chip: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: 8 },
	amounts: { alignItems: "flex-end", gap: 2 },
});
