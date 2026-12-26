import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
	BackHandler,
	Keyboard,
	Pressable,
	ScrollView,
	StyleSheet,
	TextInput,
	View,
} from "react-native";
import { formatAccountNumber } from "../../lib/account";
import { dateTime, initials } from "../../lib/date";
import { formatKobo } from "../../lib/money";
import type { ChatDraft } from "../../services/api/types";
import { useChatPrefill } from "../../stores/chat-prefill";
import { useSession } from "../../stores/session";
import { useTheme } from "../../theme";
import { PinSheet } from "../bills/pin-sheet";
import { shareReceipt } from "../bills/share-receipt";
import { SparkWordmark } from "../spark-wordmark";
import { Button } from "../ui/button";
import { Icon } from "../ui/icon";
import { Screen } from "../ui/screen";
import { Skeleton } from "../ui/skeleton";
import { Text } from "../ui/text";
import {
	AssistantLine,
	ResultCard,
	ReviewCard,
	UserBubble,
	Waveform,
} from "./cards";
import { PhotoSheet } from "./photo-sheet";
import { type ChatQuote, useChat } from "./use-chat";

const PROMPTS = [
	"Send 20k to Bukola for the generator repair",
	"Buy me 1k MTN airtime",
	"Pay 10k for light, Ikeja Electric",
];

const money = (kobo: number) => formatKobo(kobo);
const free = (kobo: number) => (kobo === 0 ? "Free" : money(kobo));

/** Everything a card shows, from the draft (who) and the quote (numbers). */
function viewOf(draft: ChatDraft, quote: ChatQuote) {
	if (draft.kind === "transfer") {
		return {
			name: draft.to.name,
			initials: initials(draft.to.name),
			where: `${draft.to.bank}, ${formatAccountNumber(draft.to.number)}`,
			/** For a receipt: the bank only, never the full number. */
			receiptWhere: draft.to.bank,
			rows: [
				{ label: "Transfer fee", value: free(quote.feeKobo) },
				{ label: "Stamp duty", value: free(quote.stampKobo) },
			],
		};
	}
	const first = draft.title.split(" ")[0] ?? draft.title;
	return {
		name: draft.title,
		initials: first.length <= 4 ? first.toUpperCase() : initials(draft.title),
		where: draft.where,
		receiptWhere: draft.title,
		rows: [{ label: "Fee", value: free(quote.feeKobo) }],
	};
}

function clock(seconds: number) {
	return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function ChatScreen() {
	const { colors, font } = useTheme();
	const firstName = useSession((s) => s.profile?.firstName ?? "");
	const router = useRouter();
	const chat = useChat();
	const { prefill, blur, canPrefill } = chat;
	useFocusEffect(
		useCallback(() => {
			// Ask again waits, rather than being lost, while a payment is open.
			if (canPrefill) {
				const said = useChatPrefill.getState().take();
				if (said !== null) prefill(said);
			}
			return blur;
		}, [prefill, blur, canPrefill]),
	);
	const { flow, stage, outcome, turn } = chat;
	const [keyboard, setKeyboard] = useState(false);

	useEffect(() => {
		const show = Keyboard.addListener("keyboardDidShow", () =>
			setKeyboard(true),
		);
		const hide = Keyboard.addListener("keyboardDidHide", () =>
			setKeyboard(false),
		);
		return () => {
			show.remove();
			hide.remove();
		};
	}, []);

	const { cancelListening } = chat;
	useEffect(() => {
		if (stage !== "listening") return;
		const sub = BackHandler.addEventListener("hardwareBackPress", () => {
			cancelListening();
			return true;
		});
		return () => sub.remove();
	}, [stage, cancelListening]);

	const draft = outcome?.kind === "draft" ? outcome.draft : null;
	const quote = flow.quote;
	const view = draft && quote ? viewOf(draft, quote) : null;
	const reviewing = !!view && (flow.step === "review" || flow.step === "pin");
	const hasText = chat.text.trim().length > 0;

	const resultDetails = (q: ChatQuote) => [
		{ label: "Total", value: money(q.totalKobo) },
		{ label: "Time", value: dateTime(new Date().toISOString()) },
		...(flow.result
			? [{ label: "Reference", value: flow.result.reference }]
			: []),
	];

	let body: React.ReactNode = null;
	if (stage === "start") {
		body = (
			<View style={styles.startBody}>
				<View style={styles.gap8}>
					<Text size={32} weight={500} accessibilityRole="header">
						{`Who are we paying, ${firstName}?`}
					</Text>
					<Text color="textMuted">
						Type it or say it. Nothing leaves your account until you approve.
					</Text>
				</View>
				<View style={[styles.prompts, { backgroundColor: colors.surface }]}>
					{PROMPTS.map((p) => (
						<Pressable
							key={p}
							accessibilityRole="button"
							accessibilityLabel={p}
							onPress={() => void chat.send(p)}
							style={styles.prompt}
						>
							<Text weight={500} style={styles.flex}>
								{p}
							</Text>
							<Icon name="chevron-right" size={16} color="textMuted" />
						</Pressable>
					))}
				</View>
			</View>
		);
	} else if (stage === "listening") {
		body = (
			<View style={styles.gap12}>
				<Text weight={500} color="textMuted">
					Listening
				</Text>
				{chat.phase === "heard" ? (
					<Text size={28} weight={500}>
						{chat.transcript}
					</Text>
				) : chat.phase === "unheard" ? (
					<View style={styles.gap12}>
						<AssistantLine text="I couldn’t hear that. Try again." />
						<Button
							label="Try again"
							variant="soft"
							onPress={() => void chat.listen()}
						/>
					</View>
				) : (
					<Skeleton height={40} />
				)}
			</View>
		);
	} else if (turn) {
		body = (
			<View style={styles.gap16}>
				<UserBubble text={turn.said} source={turn.source} />
				{outcome?.kind === "thinking" ? (
					<View testID="chat-thinking" style={styles.gap8}>
						<Skeleton height={28} />
					</View>
				) : null}
				{outcome?.kind === "ask" ? (
					<AssistantLine text={outcome.message} />
				) : null}
				{outcome?.kind === "error" ? (
					<View style={styles.gap8}>
						<AssistantLine text={outcome.message} />
						<Button label="Try again" variant="soft" onPress={chat.retry} />
					</View>
				) : null}
				{draft && flow.formError && flow.step === "form" ? (
					<AssistantLine text={flow.formError} />
				) : null}
				{draft && flow.busy && flow.step === "form" && !flow.formError ? (
					<View testID="chat-thinking" style={styles.gap8}>
						<Skeleton height={28} />
					</View>
				) : null}
				{reviewing && view && quote ? (
					<>
						<AssistantLine
							text={
								turn.source === "photo"
									? "Read from your photo. Check the details."
									: "Check the details, then approve."
							}
						/>
						<ReviewCard
							amount={money(quote.amountKobo)}
							name={view.name}
							initials={view.initials}
							where={view.where}
							rows={view.rows}
							total={money(quote.totalKobo)}
							busy={flow.busy}
							onEdit={chat.edit}
							onDecline={chat.decline}
							onApprove={flow.approve}
						/>
						{flow.reviewError ? (
							<AssistantLine text={flow.reviewError} />
						) : null}
					</>
				) : null}
				{flow.step === "done" && view && quote ? (
					<ResultCard
						kind="sent"
						amount={money(quote.amountKobo)}
						to={view.name}
						details={resultDetails(quote)}
						onShare={() =>
							void shareReceipt([
								`Sent: ${money(quote.amountKobo)} to ${view.name}`,
								view.receiptWhere,
								dateTime(new Date().toISOString()),
								`Reference ${flow.result?.reference}`,
							])
						}
					/>
				) : null}
				{flow.step === "pending" && view && quote ? (
					<ResultCard
						kind="pending"
						amount={money(quote.amountKobo)}
						to={view.name}
						details={resultDetails(quote)}
					/>
				) : null}
				{outcome?.kind === "declined" ? (
					<ResultCard
						kind="declined"
						amount={money(
							outcome.draft.kind === "transfer"
								? outcome.draft.amountKobo
								: "amountKobo" in outcome.draft.request
									? outcome.draft.request.amountKobo
									: 0,
						)}
						to={
							outcome.draft.kind === "transfer"
								? outcome.draft.to.name
								: outcome.draft.title
						}
					/>
				) : null}
			</View>
		);
	}

	const composer =
		stage === "listening" ? (
			<View style={[styles.composer, { backgroundColor: colors.surface }]}>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel="Cancel recording"
					onPress={chat.cancelListening}
					style={[styles.round, { backgroundColor: colors.surfaceSubtle }]}
				>
					<Icon name="x" size={20} />
				</Pressable>
				<Waveform />
				<Text size={14} weight={500} style={styles.tabular}>
					{clock(chat.seconds)}
				</Text>
				{chat.phase === "recording" ? (
					<Pressable
						accessibilityRole="button"
						accessibilityLabel="Stop recording"
						onPress={() => void chat.finishRecording()}
						style={[styles.round, { backgroundColor: colors.accent }]}
					>
						<Icon name="arrow-up" size={20} tint={colors.onAccent} />
					</Pressable>
				) : (
					<Pressable
						accessibilityRole="button"
						accessibilityLabel="Send recording"
						accessibilityState={{ disabled: chat.phase !== "heard" }}
						disabled={chat.phase !== "heard"}
						onPress={() => void chat.send(chat.transcript, "voice")}
						style={[
							styles.round,
							{
								backgroundColor: colors.accent,
								opacity: chat.phase === "heard" ? 1 : 0.4,
							},
						]}
					>
						<Icon name="arrow-up" size={20} tint={colors.onAccent} />
					</Pressable>
				)}
			</View>
		) : (
			<View style={[styles.composer, { backgroundColor: colors.surface }]}>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel="Add a photo of a bill"
					onPress={() => chat.setPhotoOpen(true)}
					style={[styles.round, { backgroundColor: colors.surfaceSubtle }]}
				>
					<Icon name="camera" size={20} />
				</Pressable>
				<TextInput
					accessibilityLabel="Message Spark"
					placeholder="Message Spark"
					placeholderTextColor={colors.textMuted}
					value={chat.text}
					onChangeText={chat.setText}
					onSubmitEditing={() => void chat.send(chat.text)}
					returnKeyType="send"
					maxLength={200}
					style={[styles.input, { color: colors.text, fontFamily: font(400) }]}
				/>
				{hasText ? (
					<Pressable
						accessibilityRole="button"
						accessibilityLabel="Send message"
						onPress={() => void chat.send(chat.text)}
						style={[styles.round, { backgroundColor: colors.accent }]}
					>
						<Icon name="arrow-up" size={20} tint={colors.onAccent} />
					</Pressable>
				) : (
					<Pressable
						accessibilityRole="button"
						accessibilityLabel="Speak"
						onPress={() => void chat.listen()}
						style={[styles.round, { backgroundColor: colors.surfaceSubtle }]}
					>
						<Icon name="mic" size={20} />
					</Pressable>
				)}
			</View>
		);

	return (
		<Screen
			tone="soft"
			testID="chat"
			footer={
				<View>
					{chat.notice ? (
						<Text
							size={14}
							weight={500}
							accessibilityLiveRegion="polite"
							style={[styles.notice, { color: colors.danger }]}
						>
							{chat.notice}
						</Text>
					) : null}
					{chat.needsSettings ? (
						<View style={styles.settings}>
							<Button
								label="Open Settings"
								variant="soft"
								compact
								onPress={chat.openSettings}
							/>
						</View>
					) : null}
					{composer}
					{keyboard ? null : (
						<View testID="tab-space" style={styles.tabSpace} />
					)}
				</View>
			}
		>
			<View style={styles.header}>
				<SparkWordmark
					width={87}
					animate={false}
					color={colors.text}
					boltColor={colors.accent}
				/>
				<View style={styles.headerButtons}>
					{stage === "start" ? null : (
						<Pressable
							accessibilityRole="button"
							accessibilityLabel="New chat"
							onPress={chat.newChat}
							style={[styles.round, { backgroundColor: colors.surface }]}
						>
							<Icon name="chat" size={20} />
						</Pressable>
					)}
					<Pressable
						accessibilityRole="button"
						accessibilityLabel="Chat history"
						onPress={() => router.push("/chat-history")}
						style={[styles.round, { backgroundColor: colors.surface }]}
					>
						<Icon name="history" size={20} />
					</Pressable>
				</View>
			</View>
			<PhotoSheet
				visible={chat.photoOpen}
				onClose={() => chat.setPhotoOpen(false)}
				onPick={(from) => void chat.pickPhoto(from)}
			/>
			<ScrollView
				contentContainerStyle={styles.scroll}
				keyboardShouldPersistTaps="handled"
			>
				{body}
			</ScrollView>
			{view && quote ? (
				<PinSheet
					visible={flow.step === "pin"}
					total={money(quote.totalKobo)}
					what={view.name}
					subtitle={`${money(quote.totalKobo)} to ${view.name}`}
					message={flow.pinMessage}
					locked={flow.locked}
					busy={flow.busy}
					padKey={flow.padKey}
					onComplete={(pin) => void flow.submitPin(pin)}
					onClose={flow.closePin}
				/>
			) : null}
		</Screen>
	);
}

const styles = StyleSheet.create({
	flex: { flex: 1 },
	tabular: { fontVariant: ["tabular-nums"] },
	gap8: { gap: 8 },
	gap12: { gap: 12 },
	gap16: { gap: 10 },
	header: {
		minHeight: 44,
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
	},
	headerButtons: { flexDirection: "row", gap: 8 },
	settings: { marginBottom: 8, alignItems: "flex-start" },
	scroll: { flexGrow: 1, justifyContent: "flex-end", paddingBottom: 8 },
	startBody: { gap: 24 },
	prompts: {
		borderRadius: 28,
		paddingLeft: 16,
		paddingRight: 8,
		paddingVertical: 4,
	},
	prompt: {
		minHeight: 48,
		flexDirection: "row",
		alignItems: "center",
		gap: 12,
		paddingVertical: 8,
		paddingRight: 8,
	},
	composer: {
		height: 48,
		borderRadius: 24,
		flexDirection: "row",
		alignItems: "center",
		gap: 10,
		paddingHorizontal: 6,
	},
	input: {
		flex: 1,
		minWidth: 0,
		height: 40,
		paddingLeft: 12,
		paddingVertical: 0,
		fontSize: 16,
	},
	round: {
		width: 40,
		height: 40,
		borderRadius: 20,
		alignItems: "center",
		justifyContent: "center",
	},
	notice: { marginBottom: 8, paddingHorizontal: 8 },
	tabSpace: { height: 88 },
});
