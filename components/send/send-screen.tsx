import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { formatAccountNumber } from "../../lib/account";
import { digitsOnly, nairaDigitsToKobo } from "../../lib/bills";
import { dateTime } from "../../lib/date";
import { formatKobo } from "../../lib/money";
import { ApiError, getApi } from "../../services/api";
import type {
	SendTransferRequest,
	TransferQuote,
	TransferResult,
} from "../../services/api/types";
import { useSession } from "../../stores/session";
import { useTheme } from "../../theme";
import { BillHeader, Field } from "../bills/bill-ui";
import { PinSheet } from "../bills/pin-sheet";
import { PendingView } from "../bills/results";
import { shareReceipt } from "../bills/share-receipt";
import { type PaymentAdapter, usePaymentFlow } from "../bills/use-bill-flow";
import { Button } from "../ui/button";
import { Icon } from "../ui/icon";
import { Screen } from "../ui/screen";
import { Skeleton } from "../ui/skeleton";
import { ErrorView } from "../ui/state-views";
import { Text } from "../ui/text";
import { BankSheet } from "./bank-sheet";
import { useSendData } from "./use-send-data";

/* @info - What the form hands to the payment flow. The service looks the name up again when it pays, so the name is not part of the request. */
type SendRequest = Omit<SendTransferRequest, "idempotencyKey" | "pin">;

const adapter: PaymentAdapter<SendRequest, TransferQuote, TransferResult> = {
	quote: (r) =>
		getApi().transfers.quote({
			bank: r.bank,
			number: r.number,
			amountKobo: r.amountKobo,
		}),
	pay: (r, idempotencyKey, pin) =>
		getApi().transfers.send({ ...r, idempotencyKey, pin }),
};

type Lookup =
	| { status: "idle" }
	| { status: "loading" }
	| { status: "found"; name: string }
	| { status: "missing" }
	| { status: "error"; message: string };

const initials = (name: string) =>
	name
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((w) => w[0]?.toUpperCase())
		.join("");

export function SendScreen() {
	const router = useRouter();
	const { colors } = useTheme();
	const frozen = useSession((s) => s.profile?.accountState === "frozen");
	const { state, retry } = useSendData();
	const flow = usePaymentFlow(adapter);
	const [number, setNumber] = useState("");
	const [bank, setBank] = useState("");
	const [amountDigits, setAmountDigits] = useState("");
	const [note, setNote] = useState("");
	const [banksOpen, setBanksOpen] = useState(false);
	const [lookup, setLookup] = useState<Lookup>({ status: "idle" });
	const lookupId = useRef(0);

	/* @info - Asks who owns the account once there are 10 digits and a bank. A reply for an older number or bank is dropped. */
	useEffect(() => {
		const mine = ++lookupId.current;
		if (number.length !== 10 || !bank) {
			setLookup({ status: "idle" });
			return;
		}
		setLookup({ status: "loading" });
		getApi()
			.transfers.lookupAccount({ bank, number })
			.then(({ name }) => {
				if (mine === lookupId.current) setLookup({ status: "found", name });
			})
			.catch((e) => {
				if (mine !== lookupId.current) return;
				const error = e instanceof ApiError ? e : new ApiError("unknown");
				setLookup(
					error.kind === "rejected"
						? { status: "missing" }
						: { status: "error", message: error.userMessage },
				);
			});
		return () => {
			lookupId.current += 1;
		};
	}, [number, bank]);

	const home = () => router.replace("/");
	const back = () => (router.canGoBack() ? router.back() : home());

	if (state.status !== "ready") {
		return (
			<Screen scroll tone="soft" testID="send">
				<BillHeader title="Send money" onBack={back} />
				{state.status === "loading" ? (
					<View testID="send-loading" style={styles.loading}>
						<Skeleton height={60} />
						<Skeleton height={56} />
						<Skeleton height={56} />
					</View>
				) : (
					<ErrorView message={state.error.userMessage} onRetry={retry} />
				)}
			</Screen>
		);
	}

	const { balanceKobo, recipients, banks, limit } = state;
	const leftKobo = limit.remainingTodayKobo;
	const amountKobo = nairaDigitsToKobo(amountDigits);
	const why =
		amountKobo > leftKobo
			? `That’s over your limit. You have ${formatKobo(leftKobo, true)} left today.`
			: amountKobo > balanceKobo
				? "That’s more than your balance."
				: amountKobo > 0 && amountKobo < 5000
					? "The least you can send is ₦50."
					: "";
	const found = lookup.status === "found" ? lookup.name : null;
	const ready = !!found && amountKobo > 0 && !why && !frozen;
	const request = (): SendRequest | null =>
		ready
			? {
					bank,
					number,
					amountKobo,
					...(note.trim() ? { note: note.trim() } : {}),
				}
			: null;
	const pick = (r: { bank: string; number: string }) => {
		setBank(r.bank);
		setNumber(r.number);
	};
	const totalText = flow.quote ? formatKobo(flow.quote.totalKobo) : "";

	if (flow.step === "pending") {
		return (
			<PendingView
				onHome={home}
				onActivity={() => router.replace("/activity")}
			/>
		);
	}

	if (flow.step === "done" && flow.result) {
		const paid = formatKobo(flow.quote?.amountKobo ?? amountKobo, true);
		return (
			<Screen
				tone="soft"
				testID="send-done"
				footer={
					<View style={styles.buttons}>
						<Button label="Back to Home" variant="accent" onPress={home} />
						<Button
							label="Share receipt"
							variant="soft"
							icon="share"
							onPress={() =>
								void shareReceipt([
									`Sent: ${paid} to ${found}`,
									bank,
									dateTime(new Date().toISOString()),
									`Reference ${flow.result?.reference}`,
								])
							}
						/>
					</View>
				}
			>
				<View style={[styles.checkCircle, { backgroundColor: colors.accent }]}>
					<Icon name="check" size={32} tint={colors.onAccent} />
				</View>
				<Text size={28} weight={500} accessibilityRole="header">
					Sent
				</Text>
				<Text size={18} color="textMuted">
					<Text size={18} weight={500}>
						{paid}
					</Text>
					{" went to "}
					<Text size={18} weight={500}>
						{found}
					</Text>
					{"."}
				</Text>
			</Screen>
		);
	}

	if (flow.step === "review" || flow.step === "pin") {
		return (
			<Screen
				tone="soft"
				testID="send-confirm"
				footer={
					<View style={styles.buttons}>
						{flow.reviewError ? (
							<Text
								size={14}
								weight={500}
								style={{ color: colors.danger }}
								accessibilityLiveRegion="polite"
							>
								{flow.reviewError}
							</Text>
						) : null}
						<Button
							label="Send money"
							variant="accent"
							onPress={flow.approve}
						/>
						<Button label="Cancel" variant="soft" onPress={flow.decline} />
						<View style={styles.fees}>
							<Text size={14} color="textMuted">
								Fee and stamp duty
							</Text>
							<View style={[styles.chip, { backgroundColor: colors.accent }]}>
								<Text size={14} weight={500} style={{ color: colors.onAccent }}>
									{flow.quote && flow.quote.feeKobo + flow.quote.stampKobo > 0
										? formatKobo(flow.quote.feeKobo + flow.quote.stampKobo)
										: "Free"}
								</Text>
							</View>
						</View>
					</View>
				}
			>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel="Back"
					onPress={flow.decline}
					style={[styles.round, { backgroundColor: colors.surface }]}
				>
					<Icon name="chevron-left-thin" size={22} />
				</Pressable>
				<View style={[styles.avatar, { backgroundColor: colors.surface }]}>
					<Text size={24} weight={500}>
						{initials(found ?? "")}
					</Text>
				</View>
				<Text size={28} weight={500} accessibilityRole="header">
					Are you sure?
				</Text>
				<Text size={18} color="textMuted">
					{"You’re about to send "}
					<Text size={18} weight={500}>
						{formatKobo(flow.quote?.amountKobo ?? amountKobo, true)}
					</Text>
					{" to "}
					<Text size={18} weight={500}>
						{found}
					</Text>
					{`, ${bank}, ${formatAccountNumber(number)}.`}
				</Text>
				{note.trim() ? (
					<Text color="textMuted">
						{"Description: "}
						<Text weight={500}>{note.trim()}</Text>
					</Text>
				) : null}
				<PinSheet
					visible={flow.step === "pin"}
					total={totalText}
					what={found ?? ""}
					subtitle={`${totalText} to ${found}`}
					message={flow.pinMessage}
					locked={flow.locked}
					busy={flow.busy}
					padKey={flow.padKey}
					onComplete={(pin) => void flow.submitPin(pin)}
					onClose={flow.closePin}
				/>
			</Screen>
		);
	}

	return (
		<Screen
			scroll
			tone="soft"
			testID="send"
			footer={
				<View style={styles.buttons}>
					{frozen ? (
						<Text size={14} weight={500} style={{ color: colors.danger }}>
							Your account is frozen. Unfreeze it in Settings.
						</Text>
					) : flow.formError ? (
						<Text size={14} weight={500} style={{ color: colors.danger }}>
							{flow.formError}
						</Text>
					) : null}
					<Button
						label="Continue"
						variant="accent"
						disabled={!ready}
						loading={flow.busy}
						onPress={() => {
							const req = request();
							if (req) void flow.start(req);
						}}
					/>
				</View>
			}
		>
			<BillHeader title="Send money" onBack={back} />
			<View style={styles.balance}>
				<Text size={14} color="textMuted">
					Available balance
				</Text>
				<Text size={28} weight={700}>
					{formatKobo(balanceKobo)}
				</Text>
			</View>
			{recipients.length ? (
				<View accessibilityLabel="Send again" style={styles.people}>
					{recipients.slice(0, 4).map((r) => (
						<Pressable
							key={`${r.bank}${r.number}`}
							accessibilityRole="button"
							accessibilityLabel={`Send to ${r.name}`}
							onPress={() => pick(r)}
							style={styles.person}
						>
							<View
								style={[styles.personDisc, { backgroundColor: colors.surface }]}
							>
								<Text size={14} weight={500}>
									{initials(r.name)}
								</Text>
							</View>
							<Text size={12} weight={500}>
								{r.name.split(" ")[0]}
							</Text>
						</Pressable>
					))}
				</View>
			) : null}
			<View style={styles.stack}>
				<Field
					label="Account number"
					value={formatAccountNumber(number)}
					onChangeText={(t) => setNumber(digitsOnly(t, 10))}
					placeholder="10 digits"
				/>
				<View style={styles.gap6}>
					<Text size={14} weight={500}>
						Bank
					</Text>
					<Pressable
						accessibilityRole="button"
						accessibilityLabel={bank ? `Bank, ${bank}` : "Choose a bank"}
						onPress={() => setBanksOpen(true)}
						style={[styles.bank, { backgroundColor: colors.surface }]}
					>
						<Text color={bank ? "text" : "textMuted"}>
							{bank || "Choose a bank"}
						</Text>
						<View style={styles.chevron}>
							<Icon name="chevron-left-thin" size={20} />
						</View>
					</Pressable>
					<View style={styles.lookup} accessibilityLiveRegion="polite">
						{lookup.status === "found" ? (
							<>
								<Icon name="check-circle" size={18} tint={colors.success} />
								<Text size={14} weight={500}>
									{lookup.name}
								</Text>
							</>
						) : (
							<Text
								size={14}
								style={{
									color:
										lookup.status === "missing" || lookup.status === "error"
											? colors.danger
											: colors.textMuted,
								}}
							>
								{lookup.status === "loading"
									? "Finding the account name…"
									: lookup.status === "missing"
										? "We couldn’t find that account."
										: lookup.status === "error"
											? lookup.message
											: "The account name will show here."}
							</Text>
						)}
					</View>
				</View>
				<View>
					<Field
						label="Amount"
						big
						value={amountDigits ? formatKobo(amountKobo, true) : ""}
						onChangeText={(t) =>
							setAmountDigits(digitsOnly(t, 7).replace(/^0+/, ""))
						}
						placeholder="₦0"
					/>
					<Text
						size={14}
						accessibilityLiveRegion="polite"
						style={[
							styles.hint,
							{ color: why ? colors.danger : colors.textMuted },
						]}
					>
						{why ||
							`You can send up to ${formatKobo(leftKobo, true)} more today.`}
					</Text>
				</View>
				<Field
					label="Description (optional)"
					value={note}
					onChangeText={setNote}
					placeholder="What is it for?"
					numeric={false}
					maxLength={40}
				/>
			</View>
			<BankSheet
				visible={banksOpen}
				banks={banks}
				onPick={(b) => {
					setBank(b);
					setBanksOpen(false);
				}}
				onClose={() => setBanksOpen(false)}
			/>
		</Screen>
	);
}

const styles = StyleSheet.create({
	loading: { gap: 16 },
	balance: { alignItems: "center" },
	people: { flexDirection: "row" },
	person: { flex: 1, alignItems: "center", gap: 6, minHeight: 44 },
	personDisc: {
		width: 48,
		height: 48,
		borderRadius: 24,
		alignItems: "center",
		justifyContent: "center",
	},
	stack: { gap: 14 },
	gap6: { gap: 6 },
	bank: {
		height: 56,
		borderRadius: 18,
		paddingHorizontal: 16,
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
	},
	chevron: { transform: [{ rotate: "-90deg" }] },
	lookup: {
		minHeight: 20,
		flexDirection: "row",
		alignItems: "center",
		gap: 6,
		marginTop: 2,
	},
	hint: { marginTop: 8 },
	buttons: { gap: 8 },
	checkCircle: {
		width: 72,
		height: 72,
		borderRadius: 36,
		alignItems: "center",
		justifyContent: "center",
		marginTop: 40,
	},
	round: {
		width: 44,
		height: 44,
		borderRadius: 22,
		alignItems: "center",
		justifyContent: "center",
	},
	avatar: {
		width: 72,
		height: 72,
		borderRadius: 36,
		alignItems: "center",
		justifyContent: "center",
		marginTop: 12,
	},
	fees: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "center",
		gap: 8,
		marginTop: 12,
	},
	chip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 14 },
});
