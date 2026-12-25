import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, Share, StyleSheet, View } from "react-native";
import Svg, { Line } from "react-native-svg";
import { dateTime } from "../../lib/date";
import { formatKobo, formatSignedKobo } from "../../lib/money";
import { ApiError, getApi } from "../../services/api";
import type { TransactionDetail } from "../../services/api/types";
import { useTheme } from "../../theme";
import { Button } from "../ui/button";
import { Icon } from "../ui/icon";
import { Screen } from "../ui/screen";
import { Skeleton } from "../ui/skeleton";
import { EmptyView, ErrorView } from "../ui/state-views";
import { Text } from "../ui/text";
import { ActivityMark, sentence } from "./activity-row";

/* @info - Only plain ids are sent to the service. Anything else is treated as not found without a call. */
export const isSafeId = (id: unknown): id is string =>
	typeof id === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(id);

const STATUS_LABEL = {
	successful: "Successful",
	pending: "Pending",
	failed: "Failed",
} as const;

/* @info - The words are fixed app copy chosen from the status. Only the bank name comes from the service. */
function statusNote(tx: TransactionDetail): string | null {
	const bank = tx.bankName ?? "The bank";
	if (tx.status === "pending") {
		return tx.bankName
			? `We’re waiting for ${bank} to confirm. Please don’t send it again.`
			: "We’re still processing this. Please don’t try again.";
	}
	if (tx.status === "failed") {
		return `${bank} didn’t accept it. No money left your account.`;
	}
	return null;
}

type Load =
	| { status: "loading" }
	| { status: "missing" }
	| { status: "error"; error: ApiError }
	| { status: "ready"; tx: TransactionDetail };

export function TransactionScreen({ id }: { id: unknown }) {
	const router = useRouter();
	const { colors } = useTheme();
	const [load, setLoad] = useState<Load>(
		isSafeId(id) ? { status: "loading" } : { status: "missing" },
	);
	const [copied, setCopied] = useState("");
	const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
	const loadId = useRef(0);

	useEffect(
		() => () => {
			loadId.current += 1;
			if (timer.current) clearTimeout(timer.current);
		},
		[],
	);

	const fetchOne = useCallback(async () => {
		if (!isSafeId(id)) return setLoad({ status: "missing" });
		const mine = ++loadId.current;
		setLoad({ status: "loading" });
		try {
			const tx = await getApi().account.getTransaction(id);
			if (mine === loadId.current) setLoad({ status: "ready", tx });
		} catch (e) {
			if (mine !== loadId.current) return;
			if (e instanceof ApiError && e.kind === "rejected") {
				return setLoad({ status: "missing" });
			}
			setLoad({
				status: "error",
				error: e instanceof ApiError ? e : new ApiError("unknown"),
			});
		}
	}, [id]);
	useEffect(() => {
		void fetchOne();
	}, [fetchOne]);

	/* @info - A copy only shows its check when the clipboard accepted the value. The value is never logged. */
	async function copy(label: string, value: string) {
		try {
			await Clipboard.setStringAsync(value);
		} catch {
			return;
		}
		setCopied(label);
		if (timer.current) clearTimeout(timer.current);
		timer.current = setTimeout(() => setCopied(""), 1800);
	}

	/* @info - The receipt is plain text. It carries the reference and leaves out the session ID. */
	async function share(tx: TransactionDetail) {
		const s = sentence(tx);
		const reference = tx.ids.find((r) => r.label === "Reference")?.value;
		const lines = [
			`${s.before}${s.name}${s.after}`,
			formatSignedKobo(tx.amountKobo),
			STATUS_LABEL[tx.status],
			dateTime(tx.createdAt),
			reference ? `Reference ${reference}` : null,
		].filter(Boolean);
		try {
			await Share.share({ message: lines.join("\n") });
		} catch {
			// The user closed the sheet or sharing is not available. Nothing to undo.
		}
	}

	const tx = load.status === "ready" ? load.tx : null;
	const chip =
		tx?.status === "pending"
			? { bg: colors.accent, fg: colors.onAccent }
			: tx?.status === "failed"
				? { bg: colors.danger, fg: "#FFFFFF" }
				: { bg: colors.success, fg: "#FFFFFF" };

	return (
		<Screen
			scroll
			tone="soft"
			testID="transaction"
			footer={
				tx && tx.status !== "pending" ? (
					<Button
						label="Share receipt"
						variant="accent"
						onPress={() => void share(tx)}
					/>
				) : undefined
			}
		>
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
					Transaction
				</Text>
			</View>

			{load.status === "loading" ? (
				<View testID="transaction-loading" style={styles.loading}>
					<Skeleton height={140} />
					<Skeleton height={260} />
				</View>
			) : load.status === "missing" ? (
				<EmptyView title="We couldn’t find that transaction." />
			) : load.status === "error" ? (
				<ErrorView message={load.error.userMessage} onRetry={fetchOne} />
			) : tx ? (
				<View
					accessibilityLabel="Transaction details"
					style={[styles.card, { backgroundColor: colors.surface }]}
				>
					<View style={styles.top}>
						<View style={styles.who}>
							<ActivityMark item={tx} />
							<View style={styles.whoText}>
								<Text size={16}>
									{sentence(tx).before}
									<Text size={16} weight={500}>
										{sentence(tx).name}
									</Text>
									{sentence(tx).after}
								</Text>
								<Text size={12} color="textMuted">
									{dateTime(tx.createdAt)}
								</Text>
							</View>
						</View>
						<Text size={32} weight={700} style={styles.big}>
							{formatSignedKobo(tx.amountKobo)}
						</Text>
						<View style={[styles.status, { backgroundColor: chip.bg }]}>
							<Text size={12} weight={500} style={{ color: chip.fg }}>
								{STATUS_LABEL[tx.status]}
							</Text>
						</View>
						{statusNote(tx) ? (
							<Text size={14} style={styles.note}>
								{statusNote(tx)}
							</Text>
						) : null}
					</View>

					<View aria-hidden style={styles.tearWrap}>
						<View style={styles.tear}>
							<Svg width="100%" height={2}>
								<Line
									x1="0"
									y1="1"
									x2="100%"
									y2="1"
									stroke={colors.hairline}
									strokeWidth={2}
									strokeDasharray="6 6"
								/>
							</Svg>
						</View>
						<View
							style={[
								styles.notch,
								{ left: -12, backgroundColor: colors.backgroundSoft },
							]}
						/>
						<View
							style={[
								styles.notch,
								{ right: -12, backgroundColor: colors.backgroundSoft },
							]}
						/>
					</View>

					<View style={[styles.rows, { paddingTop: 22 }]}>
						{tx.people.map((r) => (
							<View key={r.label} style={styles.row}>
								<Text size={14} color="textMuted" style={styles.key}>
									{r.label}
								</Text>
								<View style={styles.val}>
									<Text size={14} weight={500} align="right">
										{r.value}
									</Text>
									{r.sub ? (
										<Text size={12} color="textMuted" align="right">
											{r.sub}
										</Text>
									) : null}
								</View>
							</View>
						))}
					</View>

					<View style={[styles.rows, { paddingTop: 26 }]}>
						{tx.money.map((r) => (
							<View key={r.label} style={styles.row}>
								<Text size={14} color="textMuted" style={styles.key}>
									{r.label}
								</Text>
								<Text size={14} weight={500} align="right" style={styles.val}>
									{r.text ?? (r.kobo === undefined ? "" : formatKobo(r.kobo))}
								</Text>
							</View>
						))}
					</View>

					<View style={styles.ids}>
						{tx.ids.map((r) => (
							<View key={r.label} style={styles.idRow}>
								<View style={styles.idText}>
									<Text size={12} color="textMuted">
										{r.label}
									</Text>
									<Text
										size={14}
										weight={500}
										numberOfLines={1}
										style={styles.idValue}
									>
										{r.value}
									</Text>
								</View>
								<Pressable
									accessibilityRole="button"
									accessibilityLabel={
										copied === r.label ? `${r.label} copied` : `Copy ${r.label}`
									}
									onPress={() => void copy(r.label, r.copyValue ?? r.value)}
									style={[
										styles.copy,
										{ backgroundColor: colors.surfaceSubtle },
									]}
								>
									<Icon
										name={copied === r.label ? "check" : "copy"}
										size={18}
									/>
								</Pressable>
							</View>
						))}
					</View>
				</View>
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
	loading: { gap: 16 },
	card: { borderRadius: 28, overflow: "hidden" },
	top: { padding: 20, paddingBottom: 22 },
	who: { flexDirection: "row", alignItems: "center", gap: 14 },
	whoText: { flex: 1, minWidth: 0 },
	big: { marginTop: 18, fontSize: 40, lineHeight: 44, letterSpacing: -1.4 },
	status: {
		alignSelf: "flex-start",
		marginTop: 12,
		paddingVertical: 3,
		paddingHorizontal: 10,
		borderRadius: 12,
	},
	note: { marginTop: 10 },
	tearWrap: { height: 2 },
	tear: { paddingHorizontal: 20 },
	notch: {
		position: "absolute",
		top: -11,
		width: 24,
		height: 24,
		borderRadius: 12,
	},
	rows: { paddingHorizontal: 20, gap: 12 },
	row: { flexDirection: "row", justifyContent: "space-between", gap: 16 },
	key: { flexShrink: 0 },
	val: { flexShrink: 1, alignItems: "flex-end" },
	ids: { paddingHorizontal: 20, paddingTop: 22, paddingBottom: 20, gap: 8 },
	idRow: { flexDirection: "row", alignItems: "center", gap: 8 },
	idValue: { fontSize: 13, lineHeight: 20, letterSpacing: -0.26 },
	idText: { flex: 1, minWidth: 0 },
	copy: {
		width: 44,
		height: 44,
		borderRadius: 22,
		alignItems: "center",
		justifyContent: "center",
	},
});
