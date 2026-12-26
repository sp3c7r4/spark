import { type Href, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { clock, groupByDay, initials } from "../../lib/date";
import type {
	AppNotification,
	NotificationTarget,
} from "../../services/api/types";
import { unreadCount, useNotifications } from "../../stores/notifications";
import { useTheme } from "../../theme";
import { BOLT_PATH } from "../spark-wordmark-paths";
import { Avatar, type Badge } from "../ui/avatar";
import { Button } from "../ui/button";
import { Icon } from "../ui/icon";
import type { IconName } from "../ui/icons";
import { Screen } from "../ui/screen";
import { Skeleton } from "../ui/skeleton";
import { ErrorView } from "../ui/state-views";
import { Text } from "../ui/text";

/* @info - Targets are a fixed set, so a notification can only open a screen the app knows. */
function hrefFor(target: NotificationTarget): Href | null {
	switch (target.to) {
		case "transaction":
			return `/transaction/${encodeURIComponent(target.id)}`;
		case "receive":
			return "/receive";
		case "settings":
			return "/settings";
		default:
			return null;
	}
}

const ICONS: Partial<Record<AppNotification["kind"], IconName>> = {
	security: "phone",
	token: "bolt",
	limit: "gauge",
};
const BADGES: Partial<Record<AppNotification["kind"], Badge>> = {
	received: "in",
	sent: "out",
	failed: "failed",
};

function Mark({ item }: { item: AppNotification }) {
	const letters = item.name ? initials(item.name) : undefined;
	const icon = ICONS[item.kind];
	return (
		<Avatar initials={letters} badge={BADGES[item.kind]}>
			{icon ? <Icon name={icon} size={20} /> : <SparkMark />}
		</Avatar>
	);
}

function SparkMark() {
	const { colors } = useTheme();
	return (
		<Svg width={12.6} height={22} viewBox="621 0 140.4 245.4">
			<Path d={BOLT_PATH} fill={colors.text} />
		</Svg>
	);
}

export function NotificationsScreen() {
	const router = useRouter();
	const { colors } = useTheme();
	const { items, status, error } = useNotifications();
	const unread = useNotifications(unreadCount);

	useEffect(() => {
		const s = useNotifications.getState().status;
		if (s === "idle" || s === "error") void useNotifications.getState().load();
	}, []);

	const now = new Date();
	/* @info - Drawn 30 at a time, so a long list opens fast. */
	const [visible, setVisible] = useState(30);
	const open = (item: AppNotification) => {
		void useNotifications.getState().markRead(item.id);
		const href = hrefFor(item.target);
		if (href) router.push(href);
	};

	return (
		<Screen scroll tone="soft" testID="notifications">
			<View style={styles.header}>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel="Back"
					onPress={() =>
						router.canGoBack() ? router.back() : router.replace("/")
					}
					style={[styles.round, { backgroundColor: colors.surface }]}
				>
					<Icon name="chevron-left-thin" size={22} />
				</Pressable>
				<Text
					size={20}
					weight={500}
					accessibilityRole="header"
					style={styles.title}
				>
					Notifications
				</Text>
				{unread > 0 ? (
					<Pressable
						accessibilityRole="button"
						onPress={() => void useNotifications.getState().markAllRead()}
						style={[styles.markAll, { backgroundColor: colors.surface }]}
					>
						<Text size={14} weight={500}>
							Mark all read
						</Text>
					</Pressable>
				) : null}
			</View>

			{status === "loading" || status === "idle" ? (
				<View testID="notifications-loading" style={styles.loading}>
					<Skeleton height={200} />
					<Skeleton height={140} />
				</View>
			) : status === "error" ? (
				<ErrorView
					message={
						error?.userMessage ?? "Something went wrong. Please try again."
					}
					onRetry={() => void useNotifications.getState().load()}
				/>
			) : items.length === 0 ? (
				<View style={styles.empty}>
					<View style={[styles.emptyDisc, { backgroundColor: colors.surface }]}>
						<Icon name="bell" size={32} />
					</View>
					<Text size={24} weight={500} style={styles.emptyTitle}>
						Nothing yet
					</Text>
					<Text color="textMuted" align="center">
						When money comes in or your account needs you, you’ll see it here.
					</Text>
				</View>
			) : (
				groupByDay(items.slice(0, visible), (n) => n.createdAt, now).map(
					(group) => (
						<View
							key={group.label}
							style={[styles.card, { backgroundColor: colors.surface }]}
						>
							<Text
								size={14}
								color="textMuted"
								accessibilityRole="header"
								style={styles.day}
							>
								{group.label}
							</Text>
							{group.items.map((item) => (
								<Pressable
									key={item.id}
									accessibilityRole="button"
									accessibilityLabel={`${item.read ? "" : "Unread. "}${item.title}. ${item.body}. ${clock(item.createdAt)}`}
									onPress={() => open(item)}
									style={styles.row}
								>
									<Mark item={item} />
									<View style={styles.middle}>
										<Text size={14} weight={item.read ? 400 : 500}>
											{item.title}
										</Text>
										<Text size={12} color="textMuted">
											{item.body}
										</Text>
									</View>
									<View style={styles.time}>
										<Text size={12} color="textMuted">
											{clock(item.createdAt)}
										</Text>
										{item.read ? null : (
											<View
												accessibilityRole="image"
												accessibilityLabel="Unread"
												style={[styles.dot, { backgroundColor: colors.accent }]}
											/>
										)}
									</View>
								</Pressable>
							))}
						</View>
					),
				)
			)}
			{status === "ready" && items.length > visible ? (
				<Button
					label="Show more"
					variant="soft"
					onPress={() => setVisible((v) => v + 30)}
				/>
			) : null}
		</Screen>
	);
}

const styles = StyleSheet.create({
	header: {
		flexDirection: "row",
		alignItems: "center",
		gap: 14,
		minHeight: 44,
	},
	round: {
		width: 44,
		height: 44,
		borderRadius: 22,
		alignItems: "center",
		justifyContent: "center",
	},
	title: { flex: 1 },
	markAll: {
		height: 44,
		paddingHorizontal: 16,
		borderRadius: 22,
		alignItems: "center",
		justifyContent: "center",
	},
	loading: { gap: 16 },
	card: {
		borderRadius: 28,
		paddingHorizontal: 16,
		paddingTop: 12,
		paddingBottom: 8,
	},
	day: { paddingBottom: 4 },
	row: {
		flexDirection: "row",
		alignItems: "flex-start",
		gap: 14,
		paddingVertical: 10,
		minHeight: 64,
	},
	middle: { flex: 1, minWidth: 0, paddingTop: 2, gap: 2 },
	time: { alignItems: "flex-end", gap: 8, paddingTop: 3 },
	dot: { width: 10, height: 10, borderRadius: 5 },
	empty: { alignItems: "center", paddingTop: 156, paddingHorizontal: 4 },
	emptyDisc: {
		width: 72,
		height: 72,
		borderRadius: 36,
		alignItems: "center",
		justifyContent: "center",
	},
	emptyTitle: { marginTop: 20, marginBottom: 8 },
});
