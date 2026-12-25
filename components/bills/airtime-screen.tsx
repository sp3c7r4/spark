import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import {
	amountHint,
	detectNetwork,
	digitsOnly,
	formatPhone,
	nairaDigitsToKobo,
	PHONE_LENGTH,
} from "../../lib/bills";
import { dateTime } from "../../lib/date";
import { formatKobo } from "../../lib/money";
import type {
	BillRequest,
	DataPeriod,
	NetworkId,
} from "../../services/api/types";
import { useSession } from "../../stores/session";
import { useTheme } from "../../theme";
import { Button } from "../ui/button";
import { Screen } from "../ui/screen";
import { Skeleton } from "../ui/skeleton";
import { ErrorView } from "../ui/state-views";
import { Text } from "../ui/text";
import { BillHeader, Choice, Field, Grid, Pills, Tile } from "./bill-ui";
import { PinSheet } from "./pin-sheet";
import { AirtimeDone, PendingView } from "./results";
import { ReviewSheet } from "./review-sheet";
import { shareReceipt } from "./share-receipt";
import { useBillFlow } from "./use-bill-flow";
import { useBillsCatalog } from "./use-bills-catalog";

type Tab = "airtime" | "data";
const PERIODS: { id: DataPeriod; label: string }[] = [
	{ id: "daily", label: "Daily" },
	{ id: "weekly", label: "Weekly" },
	{ id: "monthly", label: "Monthly" },
];

export function AirtimeScreen() {
	const router = useRouter();
	const { colors } = useTheme();
	const { state, retry } = useBillsCatalog();
	const flow = useBillFlow();
	const frozen = useSession((s) => s.profile?.accountState === "frozen");
	const [tab, setTab] = useState<Tab>("airtime");
	const [phone, setPhone] = useState("");
	const [networkId, setNetworkId] = useState<NetworkId>("mtn");
	const [amountDigits, setAmountDigits] = useState("");
	const [period, setPeriod] = useState<DataPeriod>("daily");
	const [planId, setPlanId] = useState<string | null>(null);

	const home = () => router.replace("/");
	const back = () => (router.canGoBack() ? router.back() : home());

	if (state.status === "loading" || state.status === "error") {
		return (
			<Screen scroll tone="soft" testID="airtime">
				<BillHeader title="Airtime and data" onBack={back} />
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
	const network =
		catalog.networks.find((n) => n.id === networkId) ?? catalog.networks[0];
	if (!network) return null;
	const plans = network.plans.filter((p) => p.period === period);
	const plan = network.plans.find((p) => p.id === planId);
	const amountKobo = nairaDigitsToKobo(amountDigits);
	const hint = amountHint(amountKobo, catalog.airtime.minKobo, balanceKobo);
	const isData = tab === "data";
	const ready =
		!frozen &&
		phone.length === PHONE_LENGTH &&
		(isData ? !!plan : amountKobo > 0 && hint === "ok");

	const onPhone = (text: string) => {
		const next = digitsOnly(text, PHONE_LENGTH);
		if (next.length >= 4 && phone.slice(0, 4) !== next.slice(0, 4)) {
			const hit = detectNetwork(next, catalog.networks);
			if (hit) {
				setNetworkId(hit.id);
				setPlanId(null);
			}
		}
		setPhone(next);
	};
	const pickNetwork = (id: NetworkId) => {
		setNetworkId(id);
		setPlanId(null);
	};

	const request = (): BillRequest | null => {
		if (!ready) return null;
		return isData && plan
			? { kind: "data", network: network.id, phone, planId: plan.id }
			: { kind: "airtime", network: network.id, phone, amountKobo };
	};
	const what = isData
		? `${network.name} ${plan?.size ?? ""} data`
		: `${network.name} airtime`;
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
		const paid = formatKobo(flow.quote?.totalKobo ?? 0);
		return (
			<AirtimeDone
				title={isData ? "Data sent" : "Airtime sent"}
				phone={formatPhone(phone)}
				big={isData ? (plan?.size ?? "") : formatKobo(amountKobo, true)}
				bigNote={
					isData
						? `Valid for ${plan?.validity ?? ""}`
						: `${network.name} airtime`
				}
				network={network.name}
				paid={paid}
				onHome={home}
				onShare={() =>
					void shareReceipt([
						`${isData ? "Data sent" : "Airtime sent"}: ${what}`,
						`${paid} to ${formatPhone(phone)}`,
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
			testID="airtime"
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
			<BillHeader title="Airtime and data" onBack={back} />
			<View style={styles.stack}>
				<View>
					<Text size={14} weight={500} style={styles.sectionTitle}>
						Choose a network
					</Text>
					<View style={styles.choices}>
						{catalog.networks.map((n) => (
							<Choice
								key={n.id}
								id={n.id}
								name={n.name}
								selected={n.id === network.id}
								onPress={() => pickNetwork(n.id)}
							/>
						))}
					</View>
				</View>
				<Pills
					items={[
						{ id: "airtime" as const, label: "Airtime" },
						{ id: "data" as const, label: "Data" },
					]}
					value={tab}
					onChange={setTab}
				/>
				<Field
					label="Phone number"
					value={formatPhone(phone)}
					onChangeText={onPhone}
					placeholder="0800 000 0000"
				/>
				{isData ? (
					<View>
						<Text size={14} weight={500} style={styles.sectionTitle}>
							Choose a plan
						</Text>
						<Pills
							items={PERIODS}
							value={period}
							onChange={(p) => {
								setPeriod(p);
								setPlanId(null);
							}}
						/>
						<View style={styles.gap} />
						<Grid>
							{plans.map((p) => (
								<Tile
									key={p.id}
									height={96}
									selected={p.id === planId}
									label={`${p.size}, ${p.validity}, ${formatKobo(p.priceKobo, true)}`}
									onPress={() => setPlanId(p.id)}
								>
									<Text
										size={18}
										weight={500}
										style={{
											color: p.id === planId ? colors.onAccent : colors.text,
										}}
									>
										{p.size}
									</Text>
									<Text
										size={12}
										color={p.id === planId ? "onAccent" : "textMuted"}
									>
										{p.validity}
									</Text>
									<Text
										size={14}
										weight={500}
										style={{
											color: p.id === planId ? colors.onAccent : colors.text,
											marginTop: 4,
										}}
									>
										{formatKobo(p.priceKobo, true)}
									</Text>
								</Tile>
							))}
						</Grid>
					</View>
				) : (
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
							{catalog.airtime.quickKobo.map((k) => (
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
									? `The least you can buy is ${formatKobo(catalog.airtime.minKobo, true)}.`
									: `Balance ${formatKobo(balanceKobo)}`}
						</Text>
					</View>
				)}
			</View>

			<ReviewSheet
				visible={flow.step === "review"}
				quote={flow.quote}
				what={what}
				who={formatPhone(phone)}
				logo={{ id: network.id, name: network.name }}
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
	choices: { flexDirection: "row", paddingTop: 5 },
	gap: { height: 8 },
	hint: { marginTop: 10 },
	footer: { gap: 8 },
});
