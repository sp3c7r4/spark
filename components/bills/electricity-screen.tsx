import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import {
	ACCOUNT_LENGTH,
	amountHint,
	digitsOnly,
	formatGroups,
	METER_LENGTH,
	nairaDigitsToKobo,
} from "../../lib/bills";
import { dateTime } from "../../lib/date";
import { formatKobo } from "../../lib/money";
import { ApiError, getApi } from "../../services/api";
import type {
	BillRequest,
	Customer,
	MeterType,
} from "../../services/api/types";
import { useSession } from "../../stores/session";
import { useTheme } from "../../theme";
import { Button } from "../ui/button";
import { Icon } from "../ui/icon";
import { Screen } from "../ui/screen";
import { Skeleton } from "../ui/skeleton";
import { ErrorView } from "../ui/state-views";
import { Text } from "../ui/text";
import { BillHeader, Choice, Field, Grid, Pills, Tile } from "./bill-ui";
import { PinSheet } from "./pin-sheet";
import { ElectricityDone, PendingView } from "./results";
import { ReviewSheet } from "./review-sheet";
import { shareReceipt } from "./share-receipt";
import { useBillFlow } from "./use-bill-flow";
import { useBillsCatalog } from "./use-bills-catalog";

type Lookup =
	| { status: "idle" }
	| { status: "loading" }
	| { status: "found"; customer: Customer }
	| { status: "missing" }
	| { status: "error"; message: string };

export function ElectricityScreen() {
	const router = useRouter();
	const { colors } = useTheme();
	const { state, retry } = useBillsCatalog();
	const flow = useBillFlow();
	const frozen = useSession((s) => s.profile?.accountState === "frozen");
	const [providerId, setProviderId] = useState("ikeja");
	const [meterType, setMeterType] = useState<MeterType>("prepaid");
	const [number, setNumber] = useState("");
	const [amountDigits, setAmountDigits] = useState("");
	const [lookup, setLookup] = useState<Lookup>({ status: "idle" });
	const lookupId = useRef(0);

	const need = meterType === "prepaid" ? METER_LENGTH : ACCOUNT_LENGTH;

	/* @info - Asks who owns the number once it is complete. A reply for an older number is dropped. */
	useEffect(() => {
		const mine = ++lookupId.current;
		if (number.length !== need) {
			setLookup({ status: "idle" });
			return;
		}
		setLookup({ status: "loading" });
		getApi()
			.bills.lookupCustomer({ provider: providerId, meterType, number })
			.then((customer) => {
				if (mine === lookupId.current) setLookup({ status: "found", customer });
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
	}, [number, need, providerId, meterType]);

	const home = () => router.replace("/");
	const back = () => (router.canGoBack() ? router.back() : home());

	if (state.status === "loading" || state.status === "error") {
		return (
			<Screen scroll tone="soft" testID="electricity">
				<BillHeader title="Electricity" onBack={back} />
				{state.status === "loading" ? (
					<View testID="bills-loading" style={styles.loading}>
						<Skeleton height={96} />
						<Skeleton height={56} />
						<Skeleton height={140} />
					</View>
				) : (
					<ErrorView message={state.error.userMessage} onRetry={retry} />
				)}
			</Screen>
		);
	}

	const { catalog, balanceKobo } = state;
	const { electricity } = catalog;
	const provider =
		electricity.providers.find((p) => p.id === providerId) ??
		electricity.providers[0];
	if (!provider) return null;
	const amountKobo = nairaDigitsToKobo(amountDigits);
	const hint = amountHint(amountKobo, electricity.minKobo, balanceKobo);
	const ready =
		!frozen && lookup.status === "found" && amountKobo > 0 && hint === "ok";
	const prepaid = meterType === "prepaid";
	const what = `${provider.name} electricity`;
	const shownNumber = formatGroups(number);
	const totalText = flow.quote ? formatKobo(flow.quote.totalKobo) : "";

	const request = (): BillRequest | null =>
		ready
			? {
					kind: "electricity",
					provider: provider.id,
					meterType,
					number,
					amountKobo,
				}
			: null;

	if (flow.step === "pending") {
		return (
			<PendingView
				onHome={home}
				onActivity={() => router.replace("/activity")}
			/>
		);
	}
	if (flow.step === "done" && flow.result) {
		const paid = formatKobo(flow.quote?.totalKobo ?? 0);
		return (
			<ElectricityDone
				paid={paid}
				what={what}
				number={shownNumber}
				token={flow.result.token}
				units={flow.result.units}
				onHome={home}
				onShare={() =>
					void shareReceipt([
						`Payment successful: ${what}`,
						`${paid} for ${shownNumber}`,
						dateTime(new Date().toISOString()),
						`Reference ${flow.result?.reference}`,
					])
				}
			/>
		);
	}

	return (
		<Screen
			scroll
			tone="soft"
			testID="electricity"
			footer={
				<View style={styles.footer}>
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
						loading={flow.busy && flow.step === "form"}
						onPress={() => {
							const req = request();
							if (req) void flow.start(req);
						}}
					/>
				</View>
			}
		>
			<BillHeader title="Electricity" onBack={back} />
			<View style={styles.stack}>
				<View>
					<Text size={14} weight={500} style={styles.sectionTitle}>
						Choose a provider
					</Text>
					<ScrollView
						horizontal
						showsHorizontalScrollIndicator={false}
						contentContainerStyle={styles.providers}
					>
						{electricity.providers.map((p) => (
							<Choice
								key={p.id}
								id={p.id}
								name={p.name}
								width={68}
								selected={p.id === provider.id}
								onPress={() => setProviderId(p.id)}
							/>
						))}
					</ScrollView>
				</View>
				<Pills
					items={[
						{ id: "prepaid" as const, label: "Prepaid" },
						{ id: "postpaid" as const, label: "Postpaid" },
					]}
					value={meterType}
					onChange={(t) => {
						setMeterType(t);
						setNumber("");
					}}
				/>
				<View>
					<Field
						label={prepaid ? "Meter number" : "Account number"}
						value={shownNumber}
						onChangeText={(t) => setNumber(digitsOnly(t, need))}
						placeholder={prepaid ? "11 digits" : "10 digits"}
					/>
					<View style={styles.customer} accessibilityLiveRegion="polite">
						{lookup.status === "found" ? (
							<>
								<Icon name="check-circle" size={18} tint={colors.success} />
								<Text size={14}>
									<Text size={14} weight={500}>
										{lookup.customer.name}
									</Text>
									{`, ${lookup.customer.area}`}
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
									? "Checking…"
									: lookup.status === "missing"
										? prepaid
											? "We couldn’t find that meter."
											: "We couldn’t find that account."
										: lookup.status === "error"
											? lookup.message
											: "We’ll show the customer’s name to confirm."}
							</Text>
						)}
					</View>
				</View>
				<View>
					<Field
						label="Amount"
						big
						value={
							amountDigits
								? formatKobo(nairaDigitsToKobo(amountDigits), true)
								: ""
						}
						onChangeText={(t) =>
							setAmountDigits(digitsOnly(t, 7).replace(/^0+/, ""))
						}
						placeholder="₦0"
					/>
					<View style={styles.gap} />
					<Grid>
						{electricity.quickKobo.map((k) => (
							<Tile
								key={k}
								height={48}
								selected={k === amountKobo}
								label={formatKobo(k, true)}
								onPress={() => setAmountDigits(String(k / 100))}
							>
								<Text
									size={14}
									weight={500}
									style={{
										color: k === amountKobo ? colors.onAccent : colors.text,
									}}
								>
									{formatKobo(k, true)}
								</Text>
							</Tile>
						))}
					</Grid>
					<Text
						size={14}
						accessibilityLiveRegion="polite"
						style={[
							styles.hint,
							{ color: hint === "ok" ? colors.textMuted : colors.danger },
						]}
					>
						{hint === "balance"
							? "That’s more than your balance."
							: hint === "min"
								? `The least you can buy is ${formatKobo(electricity.minKobo, true)}.`
								: `Balance ${formatKobo(balanceKobo)}`}
					</Text>
				</View>
			</View>

			<ReviewSheet
				visible={flow.step === "review"}
				quote={flow.quote}
				what={what}
				who={shownNumber}
				logo={{ id: provider.id, name: provider.name }}
				error={flow.reviewError}
				onDecline={flow.decline}
				onApprove={flow.approve}
			/>
			<PinSheet
				visible={flow.step === "pin"}
				total={totalText}
				what={what}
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

const styles = StyleSheet.create({
	loading: { gap: 16 },
	stack: { gap: 20 },
	sectionTitle: { marginBottom: 10 },
	providers: { gap: 10, paddingTop: 5, paddingHorizontal: 2 },
	customer: {
		marginTop: 8,
		minHeight: 20,
		flexDirection: "row",
		alignItems: "center",
		gap: 6,
	},
	gap: { height: 8 },
	hint: { marginTop: 10 },
	footer: { gap: 8 },
});
