import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { groupByDay } from "../../lib/date";
import { ApiError, getApi } from "../../services/api";
import type { ActivityItem } from "../../services/api/types";
import { useTheme } from "../../theme";
import { Button } from "../ui/button";
import { Icon } from "../ui/icon";
import { Screen } from "../ui/screen";
import { Skeleton } from "../ui/skeleton";
import { ErrorView } from "../ui/state-views";
import { Text } from "../ui/text";
import { ActivityRow } from "./activity-row";

type Filter = "all" | "in" | "out";
type Load =
	| { status: "loading" }
	| { status: "error"; error: ApiError }
	| { status: "ready"; items: ActivityItem[] };

const PAGE = 30;
const FILTERS: { id: Filter; label: string; empty: string }[] = [
	{ id: "all", label: "All", empty: "No activity yet" },
	{ id: "in", label: "Money in", empty: "No money in yet" },
	{ id: "out", label: "Money out", empty: "No money out yet" },
];

export function ActivityScreen() {
	const router = useRouter();
	const { colors } = useTheme();
	const [load, setLoad] = useState<Load>({ status: "loading" });
	const [filter, setFilter] = useState<Filter>("all");
	/* @info - A long history is drawn 30 rows at a time, so the screen opens fast however many items there are. */
	const [visible, setVisible] = useState(PAGE);

	/* @info - A reply for an older load, or one that lands after the screen closed, is dropped. */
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
			const items = await getApi().account.getActivity();
			if (mine === loadId.current) setLoad({ status: "ready", items });
		} catch (e) {
			if (mine === loadId.current) {
				setLoad({
					status: "error",
					error: e instanceof ApiError ? e : new ApiError("unknown"),
				});
			}
		}
	}, []);
	useEffect(() => {
		void fetchAll();
	}, [fetchAll]);

	const now = new Date();
	const shown =
		load.status === "ready"
			? load.items.filter(
					(i) =>
						filter === "all" ||
						(filter === "in" ? i.amountKobo > 0 : i.amountKobo < 0),
				)
			: [];
	const rows = shown.slice(0, visible);

	return (
		<Screen scroll tone="soft" testID="activity">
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
				<Text size={20} weight={500} accessibilityRole="header">
					Activity
				</Text>
			</View>

			<View accessibilityLabel="Filter" style={styles.filters}>
				{FILTERS.map((f) => {
					const on = filter === f.id;
					return (
						<Pressable
							key={f.id}
							accessibilityRole="button"
							accessibilityState={{ selected: on }}
							onPress={() => {
								setFilter(f.id);
								setVisible(PAGE);
							}}
							style={[
								styles.chip,
								{ backgroundColor: on ? colors.accent : colors.surface },
							]}
						>
							<Text
								size={14}
								weight={500}
								style={{ color: on ? colors.onAccent : colors.text }}
							>
								{f.label}
							</Text>
						</Pressable>
					);
				})}
			</View>

			{load.status === "loading" ? (
				<View testID="activity-loading" style={styles.loading}>
					<Skeleton height={220} />
					<Skeleton height={160} />
				</View>
			) : load.status === "error" ? (
				<ErrorView message={load.error.userMessage} onRetry={fetchAll} />
			) : shown.length === 0 ? (
				<Text color="textMuted" align="center" style={styles.empty}>
					{FILTERS.find((f) => f.id === filter)?.empty}
				</Text>
			) : (
				groupByDay(rows, (i) => i.createdAt, now).map((group) => (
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
							<ActivityRow
								key={item.id}
								item={item}
								hidden={false}
								onPress={() =>
									router.push(`/transaction/${encodeURIComponent(item.id)}`)
								}
							/>
						))}
					</View>
				))
			)}
			{load.status === "ready" && shown.length > visible ? (
				<Button
					label="Show more"
					variant="soft"
					onPress={() => setVisible((v) => v + PAGE)}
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
	filters: { flexDirection: "row", gap: 8 },
	chip: {
		height: 44,
		paddingHorizontal: 18,
		borderRadius: 22,
		alignItems: "center",
		justifyContent: "center",
	},
	loading: { gap: 16 },
	empty: { paddingVertical: 40 },
	card: {
		borderRadius: 28,
		paddingHorizontal: 16,
		paddingTop: 12,
		paddingBottom: 8,
	},
	day: { paddingBottom: 4 },
});
