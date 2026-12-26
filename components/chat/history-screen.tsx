import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";
import { dateTime } from "../../lib/date";
import { ApiError, getApi } from "../../services/api";
import type { ChatOutcome, ChatSummary } from "../../services/api/types";
import { useTheme } from "../../theme";
import { Button } from "../ui/button";
import { Icon } from "../ui/icon";
import { Screen } from "../ui/screen";
import { Skeleton } from "../ui/skeleton";
import { ErrorView } from "../ui/state-views";
import { Text } from "../ui/text";

export const OUTCOME_LABEL: Record<ChatOutcome, string> = {
	asked: "Question",
	declined: "Declined",
	sent: "Sent",
	pending: "Pending",
	failed: "Failed",
	abandoned: "Not paid",
};

type Load =
	| { status: "loading" }
	| { status: "error"; error: ApiError }
	| { status: "ready"; items: ChatSummary[]; next?: string };

const asError = (e: unknown) =>
	e instanceof ApiError ? e : new ApiError("unknown");

/** Shared by the list and the conversation: a round Back button and a title. */
export function HistoryHeader({
	title,
	action,
}: {
	title: string;
	action?: { label: string; onPress: () => void };
}) {
	const router = useRouter();
	const { colors } = useTheme();
	return (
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
				style={styles.flex}
			>
				{title}
			</Text>
			{action ? (
				<Pressable
					accessibilityRole="button"
					accessibilityLabel={action.label}
					onPress={action.onPress}
					style={styles.action}
				>
					<Text weight={500} style={{ color: colors.danger }}>
						{action.label}
					</Text>
				</Pressable>
			) : null}
		</View>
	);
}

export function HistoryScreen() {
	const router = useRouter();
	const { colors } = useTheme();
	const [load, setLoad] = useState<Load>({ status: "loading" });
	const [more, setMore] = useState(false);
	const [moreError, setMoreError] = useState<string | null>(null);
	const loadId = useRef(0);
	useEffect(
		() => () => {
			loadId.current += 1;
		},
		[],
	);

	const fetchFirst = useCallback(async () => {
		const mine = ++loadId.current;
		setLoad({ status: "loading" });
		try {
			const { items, next } = await getApi().chat.history.list();
			if (mine === loadId.current) {
				setLoad({ status: "ready", items, ...(next ? { next } : {}) });
			}
		} catch (e) {
			if (mine === loadId.current)
				setLoad({ status: "error", error: asError(e) });
		}
	}, []);
	useEffect(() => {
		void fetchFirst();
	}, [fetchFirst]);

	/* Coming back from a conversation (it may have been deleted): refresh quietly, no skeleton. */
	const seen = useRef(false);
	useFocusEffect(
		useCallback(() => {
			if (!seen.current) {
				seen.current = true;
				return;
			}
			const mine = ++loadId.current;
			getApi()
				.chat.history.list()
				.then(({ items, next }) => {
					if (mine === loadId.current) {
						setLoad({ status: "ready", items, ...(next ? { next } : {}) });
					}
				})
				.catch(() => undefined);
		}, []),
	);

	const loadMore = async () => {
		if (load.status !== "ready" || !load.next || more) return;
		const mine = loadId.current;
		setMore(true);
		setMoreError(null);
		try {
			const page = await getApi().chat.history.list({ cursor: load.next });
			if (mine === loadId.current) {
				setLoad({
					status: "ready",
					items: [...load.items, ...page.items],
					...(page.next ? { next: page.next } : {}),
				});
			}
		} catch (e) {
			// The chats already on screen stay; only the extra page failed.
			if (mine === loadId.current) setMoreError(asError(e).userMessage);
		} finally {
			setMore(false);
		}
	};

	const clearAll = () =>
		Alert.alert(
			"Clear all chats?",
			"This removes your chat history. Payments and Activity are not affected.",
			[
				{ text: "Cancel", style: "cancel" },
				{
					text: "Clear all",
					style: "destructive",
					onPress: () => {
						void getApi()
							.chat.history.clear()
							.then(() => setLoad({ status: "ready", items: [] }))
							.catch((e) => setLoad({ status: "error", error: asError(e) }));
					},
				},
			],
		);

	const hasItems = load.status === "ready" && load.items.length > 0;
	return (
		<Screen scroll tone="soft" testID="chat-history">
			<HistoryHeader
				title="Chats"
				{...(hasItems
					? { action: { label: "Clear all", onPress: clearAll } }
					: {})}
			/>
			{load.status === "loading" ? (
				<View testID="history-loading" style={styles.gap}>
					<Skeleton height={64} />
					<Skeleton height={64} />
					<Skeleton height={64} />
				</View>
			) : load.status === "error" ? (
				<ErrorView message={load.error.userMessage} onRetry={fetchFirst} />
			) : load.items.length === 0 ? (
				<Text color="textMuted" align="center" style={styles.empty}>
					No chats yet. Your conversations will show here.
				</Text>
			) : (
				<>
					<View style={[styles.card, { backgroundColor: colors.surface }]}>
						{load.items.map((c) => (
							<Pressable
								key={c.id}
								accessibilityRole="button"
								accessibilityLabel={`${c.title}, ${OUTCOME_LABEL[c.outcome]}`}
								onPress={() =>
									router.push(`/chat-history/${encodeURIComponent(c.id)}`)
								}
								style={styles.row}
							>
								<View style={styles.flex}>
									<Text weight={500} numberOfLines={1}>
										{c.title}
									</Text>
									<Text size={14} color="textMuted">
										{`${dateTime(c.startedAt)} · ${OUTCOME_LABEL[c.outcome]}`}
									</Text>
								</View>
								<Icon name="chevron-right" size={16} color="textMuted" />
							</Pressable>
						))}
					</View>
					{moreError ? (
						<Text color="textMuted" align="center">
							{moreError}
						</Text>
					) : null}
					{load.next ? (
						<Button
							label="Load more"
							variant="soft"
							loading={more}
							onPress={() => void loadMore()}
						/>
					) : null}
				</>
			)}
		</Screen>
	);
}

const styles = StyleSheet.create({
	flex: { flex: 1 },
	gap: { gap: 12 },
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
	action: {
		minHeight: 44,
		minWidth: 44,
		justifyContent: "center",
		alignItems: "flex-end",
	},
	empty: { paddingVertical: 40 },
	card: { borderRadius: 24, paddingHorizontal: 16, paddingVertical: 4 },
	row: { minHeight: 64, flexDirection: "row", alignItems: "center", gap: 12 },
});
