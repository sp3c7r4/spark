import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Pressable, StyleSheet, View } from "react-native";
import { looksSensitive } from "../../lib/chat";
import { formatKobo } from "../../lib/money";
import { ApiError, getApi } from "../../services/api";
import type { ChatConversation, ChatTurn } from "../../services/api/types";
import { useChatPrefill } from "../../stores/chat-prefill";
import { useTheme } from "../../theme";
import { isSafeId } from "../activity/transaction-screen";
import { Screen } from "../ui/screen";
import { Skeleton } from "../ui/skeleton";
import { ErrorView } from "../ui/state-views";
import { Text } from "../ui/text";
import { AssistantLine, UserBubble } from "./cards";
import { HistoryHeader, OUTCOME_LABEL } from "./history-screen";

type Load =
	| { status: "loading" }
	| { status: "missing" }
	| { status: "error"; error: ApiError }
	| { status: "ready"; chat: ChatConversation };

const asError = (e: unknown) =>
	e instanceof ApiError ? e : new ApiError("unknown");

/** What happened to a draft. Nothing here can pay: it is a record. */
function OutcomeRow({ turn }: { turn: ChatTurn }) {
	const router = useRouter();
	const { colors } = useTheme();
	if (turn.outcome === "asked") return null;
	const tint =
		turn.outcome === "sent"
			? colors.success
			: turn.outcome === "failed" || turn.outcome === "declined"
				? colors.danger
				: colors.text;
	const what =
		turn.amountKobo !== undefined && turn.name
			? `${formatKobo(turn.amountKobo)} to ${turn.name}`
			: (turn.name ?? "");
	return (
		<View
			accessibilityLabel={`${OUTCOME_LABEL[turn.outcome]}, ${what}`}
			style={[styles.outcome, { backgroundColor: colors.surface }]}
		>
			<Text weight={500} style={{ color: tint }}>
				{OUTCOME_LABEL[turn.outcome]}
			</Text>
			<Text size={14} color="textMuted">
				{what}
			</Text>
			{turn.outcome === "pending" && turn.transactionId ? (
				<Pressable
					accessibilityRole="link"
					accessibilityLabel="View transaction"
					onPress={() =>
						router.push(
							`/transaction/${encodeURIComponent(turn.transactionId ?? "")}`,
						)
					}
					style={styles.link}
				>
					<Text size={14} weight={500}>
						View transaction
					</Text>
				</Pressable>
			) : null}
		</View>
	);
}

export function HistoryConversationScreen({ id }: { id: unknown }) {
	const router = useRouter();
	const [load, setLoad] = useState<Load>(
		isSafeId(id) ? { status: "loading" } : { status: "missing" },
	);
	const loadId = useRef(0);
	useEffect(
		() => () => {
			loadId.current += 1;
		},
		[],
	);
	const fetchOne = useCallback(async () => {
		if (!isSafeId(id)) return setLoad({ status: "missing" });
		const mine = ++loadId.current;
		setLoad({ status: "loading" });
		try {
			const chat = await getApi().chat.history.get({ id });
			if (mine === loadId.current) setLoad({ status: "ready", chat });
		} catch (e) {
			if (mine !== loadId.current) return;
			const error = asError(e);
			setLoad(
				error.kind === "rejected"
					? { status: "missing" }
					: { status: "error", error },
			);
		}
	}, [id]);
	useEffect(() => {
		void fetchOne();
	}, [fetchOne]);

	const remove = () =>
		Alert.alert(
			"Delete this chat?",
			"Payments and Activity are not affected.",
			[
				{ text: "Cancel", style: "cancel" },
				{
					text: "Delete",
					style: "destructive",
					onPress: () => {
						if (!isSafeId(id)) return;
						void getApi()
							.chat.history.remove({ id })
							.then(() => router.back())
							.catch((e) => setLoad({ status: "error", error: asError(e) }));
					},
				},
			],
		);

	const askAgain = (said: string) => {
		useChatPrefill.getState().set(said);
		router.dismissTo("/spark");
	};

	return (
		<Screen scroll tone="soft" testID="chat-conversation">
			<HistoryHeader
				title="Chat"
				{...(load.status === "ready"
					? { action: { label: "Delete", onPress: remove } }
					: {})}
			/>
			{load.status === "loading" ? (
				<View testID="conversation-loading" style={styles.gap}>
					<Skeleton height={64} />
					<Skeleton height={120} />
				</View>
			) : load.status === "missing" ? (
				<Text color="textMuted" align="center" style={styles.empty}>
					We could not find that chat.
				</Text>
			) : load.status === "error" ? (
				<ErrorView message={load.error.userMessage} onRetry={fetchOne} />
			) : (
				load.chat.turns.map((turn) => (
					<View key={turn.id} style={styles.gap}>
						<UserBubble
							text={looksSensitive(turn.said) ? "Message hidden" : turn.said}
							source={turn.source}
						/>
						{turn.source === "photo" ? null : (
							<Pressable
								accessibilityRole="button"
								accessibilityLabel={`Ask again: ${turn.said}`}
								onPress={() => askAgain(turn.said)}
								style={styles.again}
							>
								<Text size={14} weight={500}>
									Ask again
								</Text>
							</Pressable>
						)}
						{turn.question ? <AssistantLine text={turn.question} /> : null}
						<OutcomeRow turn={turn} />
					</View>
				))
			)}
		</Screen>
	);
}

const styles = StyleSheet.create({
	gap: { gap: 10 },
	empty: { paddingVertical: 40 },
	again: { alignSelf: "flex-end", minHeight: 44, justifyContent: "center" },
	outcome: { borderRadius: 20, padding: 14, gap: 2 },
	link: { minHeight: 44, justifyContent: "center" },
});
