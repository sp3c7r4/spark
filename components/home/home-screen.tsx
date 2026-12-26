import { type Href, useRouter } from "expo-router";

import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { greeting, groupByDay, initials } from "../../lib/date";
import { ApiError, getApi } from "../../services/api";
import type { ActivityItem } from "../../services/api/types";
import { unreadCount, useNotifications } from "../../stores/notifications";
import { useSession } from "../../stores/session";
import { useTheme } from "../../theme";
import { ActivityRow } from "../activity/activity-row";
import { Icon } from "../ui/icon";
import type { IconName } from "../ui/icons";
import { Screen } from "../ui/screen";
import { Skeleton } from "../ui/skeleton";
import { ErrorView } from "../ui/state-views";
import { Text } from "../ui/text";
import { BalanceCard } from "./balance-card";

/** Recent activity on Home shows at most this many. */
const RECENT_MAX = 10;

type Data = {
	availableKobo: number;
	accountNumber: string;
	activity: ActivityItem[];
};
type Load =
	| { status: "loading" }
	| { status: "error"; error: ApiError }
	| { status: "ready"; data: Data };

const ACTIONS: { label: string; icon: IconName; to: Href }[] = [
	{ label: "Send", icon: "arrow-up-right", to: "/send" },
	{ label: "Receive", icon: "arrow-down-left", to: "/receive" },
	{ label: "Airtime", icon: "phone", to: "/airtime" },
	{ label: "Electricity", icon: "bolt", to: "/electricity" },
];

export function HomeScreen() {
	const router = useRouter();
	const { colors } = useTheme();
	const profile = useSession((s) => s.profile);
	const unread = useNotifications(unreadCount);
	const [load, setLoad] = useState<Load>({ status: "loading" });
	const [hidden, setHidden] = useState(false);

	/* @info - Each load gets a number. A reply for an older load, or one that lands after Home closed, is dropped. */
	const loadId = useRef(0);
	useEffect(
		() => () => {
			loadId.current += 1;
		},
		[],
	);

	const fetchAll = useCallback(async () => {
		const mine = ++loadId.current;
		setLoad({ status: "loading" });
		try {
			const api = getApi();
			const [balance, details, activity] = await Promise.all([
				api.account.getBalance(),
				api.account.getDetails(),
				api.account.getActivity({ limit: RECENT_MAX }),
			]);
			if (mine !== loadId.current) return;
			setLoad({
				status: "ready",
				data: {
					availableKobo: balance.availableKobo,
					accountNumber: details.accountNumber,
					activity: activity.slice(0, RECENT_MAX),
				},
			});
		} catch (e) {
			if (mine !== loadId.current) return;
			setLoad({
				status: "error",
				error: e instanceof ApiError ? e : new ApiError("unknown"),
			});
		}
	}, []);

	useEffect(() => {
		void fetchAll();
		if (useNotifications.getState().status === "idle") {
			void useNotifications.getState().load();
		}
	}, [fetchAll]);

	const now = new Date();
	const name = profile ? `${profile.firstName} ${profile.lastName}` : "";

	return (
		<Screen scroll hideScrollbar tone="soft" testID="home">
			<View style={styles.header}>
				<View
					accessibilityElementsHidden
					importantForAccessibility="no-hide-descendants"
					style={[styles.avatar, { backgroundColor: colors.accent }]}
				>
					<Text size={16} weight={600} style={{ color: colors.onAccent }}>
						{initials(name)}
					</Text>
				</View>
				<View style={styles.who}>
					<Text size={14} color="textMuted">
						{greeting(now)}
					</Text>
					<Text size={18} weight={500}>
						{name}
					</Text>
				</View>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel={
						unread ? `Notifications, ${unread} unread` : "Notifications"
					}
					onPress={() => router.push("/notifications")}
					style={[styles.bell, { backgroundColor: colors.surface }]}
				>
					<Icon name="bell" size={22} />
					{unread ? (
						<View style={[styles.count, { backgroundColor: colors.accent }]}>
							<Text size={12} weight={700} style={{ color: colors.onAccent }}>
								{unread}
							</Text>
						</View>
					) : null}
				</Pressable>
			</View>

			{load.status === "loading" ? (
				<View testID="home-loading" style={styles.loading}>
					<Skeleton height={174} />
					<Skeleton height={60} />
					<Skeleton height={220} />
				</View>
			) : load.status === "error" ? (
				<ErrorView message={load.error.userMessage} onRetry={fetchAll} />
			) : (
				<>
					<BalanceCard
						availableKobo={load.data.availableKobo}
						accountNumber={load.data.accountNumber}
						hidden={hidden}
						onToggle={() => setHidden((h) => !h)}
					/>
					<View accessibilityLabel="Quick actions" style={styles.actions}>
						{ACTIONS.map((a) => (
							<Pressable
								key={a.label}
								accessibilityRole="button"
								accessibilityLabel={a.label}
								onPress={() => router.push(a.to)}
								style={styles.action}
							>
								<View
									style={[styles.disc, { backgroundColor: colors.surface }]}
								>
									<Icon name={a.icon} size={24} />
								</View>
								<Text size={12} weight={500}>
									{a.label}
								</Text>
							</Pressable>
						))}
					</View>
					<View
						accessibilityLabel="Recent activity"
						style={[styles.card, { backgroundColor: colors.surface }]}
					>
						<View style={styles.cardHead}>
							<Text size={20} weight={500} accessibilityRole="header">
								Recent activity
							</Text>
							<Pressable
								accessibilityRole="button"
								accessibilityLabel="View all activity"
								onPress={() => router.push("/activity")}
								style={[
									styles.viewAll,
									{ backgroundColor: colors.surfaceSubtle },
								]}
							>
								<Text size={14} weight={500}>
									View all
								</Text>
							</Pressable>
						</View>
						{load.data.activity.length === 0 ? (
							<Text color="textMuted" style={styles.empty}>
								No activity yet
							</Text>
						) : (
							groupByDay(load.data.activity, (i) => i.createdAt, now).map(
								(group) => (
									<View key={group.label}>
										<Text
											size={14}
											color="textMuted"
											accessibilityRole="header"
											style={styles.day}
										>
											{group.label}
										</Text>
										{group.items.map((item) => (
											<ActivityRow
												key={item.id}
												item={item}
												hidden={hidden}
												onPress={() =>
													router.push(
														`/transaction/${encodeURIComponent(item.id)}`,
													)
												}
											/>
										))}
									</View>
								),
							)
						)}
					</View>
					<View style={styles.spacer} />
				</>
			)}
		</Screen>
	);
}

const styles = StyleSheet.create({
	header: { flexDirection: "row", alignItems: "center", gap: 12 },
	avatar: {
		width: 44,
		height: 44,
		borderRadius: 22,
		alignItems: "center",
		justifyContent: "center",
	},
	who: { flex: 1 },
	bell: {
		width: 44,
		height: 44,
		borderRadius: 22,
		alignItems: "center",
		justifyContent: "center",
	},
	count: {
		position: "absolute",
		top: -3,
		right: -3,
		minWidth: 20,
		height: 20,
		paddingHorizontal: 5,
		borderRadius: 10,
		alignItems: "center",
		justifyContent: "center",
	},
	loading: { gap: 16 },
	actions: { flexDirection: "row" },
	action: { flex: 1, alignItems: "center", gap: 8, minHeight: 44 },
	disc: {
		width: 60,
		height: 60,
		borderRadius: 30,
		alignItems: "center",
		justifyContent: "center",
	},
	card: { borderRadius: 32, paddingHorizontal: 16, paddingVertical: 12 },
	cardHead: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		marginBottom: 4,
	},
	viewAll: {
		height: 44,
		paddingHorizontal: 18,
		borderRadius: 22,
		alignItems: "center",
		justifyContent: "center",
	},
	day: { paddingTop: 8, paddingBottom: 4 },
	empty: { paddingVertical: 24, textAlign: "center" },
	spacer: { height: 100 },
});
