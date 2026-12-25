import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { formatAccountNumber } from "../../lib/account";
import { ApiError, getApi } from "../../services/api";
import type { AccountDetails } from "../../services/api/types";
import { useTheme } from "../../theme";
import { BillHeader } from "../bills/bill-ui";
import { shareReceipt } from "../bills/share-receipt";
import { BOLT_PATH } from "../spark-wordmark-paths";
import { Button } from "../ui/button";
import { Screen } from "../ui/screen";
import { Skeleton } from "../ui/skeleton";
import { ErrorView } from "../ui/state-views";
import { Text } from "../ui/text";

/* @info - The card is artwork on the accent yellow in both themes, so its extra colours are fixed here and are not theme tokens. */
const CARD = {
	bolt: "#FFDA45",
	chip: "rgba(255,255,255,0.72)",
	white: "#FFFFFF",
};

type Load =
	| { status: "loading" }
	| { status: "error"; error: ApiError }
	| { status: "ready"; details: AccountDetails };

export function ReceiveScreen() {
	const router = useRouter();
	const { colors } = useTheme();
	const [load, setLoad] = useState<Load>({ status: "loading" });
	const [copied, setCopied] = useState(false);
	const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
	const loadId = useRef(0);

	useEffect(
		() => () => {
			loadId.current += 1;
			if (timer.current) clearTimeout(timer.current);
		},
		[],
	);
	const fetchDetails = useCallback(async () => {
		const mine = ++loadId.current;
		setLoad({ status: "loading" });
		try {
			const details = await getApi().account.getDetails();
			if (mine === loadId.current) setLoad({ status: "ready", details });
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
		void fetchDetails();
	}, [fetchDetails]);

	/* @info - "Copied" shows only if the clipboard took the number. The number is never logged. */
	async function copy(details: AccountDetails) {
		try {
			await Clipboard.setStringAsync(details.accountNumber);
		} catch {
			return;
		}
		setCopied(true);
		if (timer.current) clearTimeout(timer.current);
		timer.current = setTimeout(() => setCopied(false), 1800);
	}

	const back = () => (router.canGoBack() ? router.back() : router.replace("/"));
	const d = load.status === "ready" ? load.details : null;
	const digits = d?.accountNumber.split("") ?? [];

	return (
		<Screen
			scroll
			tone="soft"
			testID="receive"
			footer={
				d ? (
					<Button
						label="Share account details"
						variant="secondary"
						icon="share"
						onPress={() =>
							void shareReceipt([
								d.accountName,
								d.bankName,
								formatAccountNumber(d.accountNumber),
							])
						}
					/>
				) : undefined
			}
		>
			<BillHeader title="Receive money" onBack={back} />
			<Text color="textMuted">
				Copy your account number and send it to whoever is paying you.
			</Text>
			{load.status === "loading" ? (
				<View testID="receive-loading">
					<Skeleton height={260} />
				</View>
			) : load.status === "error" ? (
				<ErrorView message={load.error.userMessage} onRetry={fetchDetails} />
			) : d ? (
				<>
					<View
						accessibilityLabel="Account details"
						style={[styles.card, { backgroundColor: colors.accent }]}
					>
						<View
							style={styles.bolt}
							importantForAccessibility="no-hide-descendants"
							accessibilityElementsHidden
						>
							<Svg width={188.8} height={330} viewBox="621 0 140.4 245.4">
								<Path d={BOLT_PATH} fill={CARD.bolt} />
							</Svg>
						</View>
						<Text size={14} weight={500} style={{ color: colors.onAccent }}>
							Account number
						</Text>
						<View
							accessible
							accessibilityRole="image"
							accessibilityLabel={`Account number ${digits.join(" ")}`}
							style={styles.chips}
						>
							{digits.map((digit, i) => (
								<View
									// biome-ignore lint/suspicious/noArrayIndexKey: digits repeat, and the position is the identity
									key={i}
									style={[
										styles.chip,
										{ marginLeft: i === 0 ? 0 : i === 3 || i === 6 ? 9 : 3 },
									]}
								>
									<Text
										size={22}
										weight={700}
										style={{ color: colors.onAccent }}
									>
										{digit}
									</Text>
								</View>
							))}
						</View>
						<View style={styles.pair}>
							<View style={styles.half}>
								<Text size={14} style={{ color: colors.onAccent }}>
									Bank
								</Text>
								<Text weight={500} style={{ color: colors.onAccent }}>
									{d.bankName}
								</Text>
							</View>
							<View style={styles.half}>
								<Text size={14} style={{ color: colors.onAccent }}>
									Account name
								</Text>
								<Text weight={500} style={{ color: colors.onAccent }}>
									{d.accountName}
								</Text>
							</View>
						</View>
						<View style={styles.copy}>
							<Button
								label={copied ? "Copied" : "Copy account number"}
								variant="primary"
								icon={copied ? "check" : "copy"}
								onPress={() => void copy(d)}
							/>
						</View>
					</View>
					<View style={styles.notes}>
						<View style={styles.note}>
							<Text size={14} color="textMuted">
								Fee to receive
							</Text>
							<Text size={14} weight={500}>
								Free
							</Text>
						</View>
						<View style={styles.note}>
							<Text size={14} color="textMuted">
								When it arrives
							</Text>
							<Text size={14} weight={500}>
								We’ll notify you
							</Text>
						</View>
					</View>
				</>
			) : null}
		</Screen>
	);
}

const styles = StyleSheet.create({
	card: {
		borderRadius: 32,
		overflow: "hidden",
		paddingTop: 22,
		paddingHorizontal: 20,
		paddingBottom: 20,
	},
	bolt: { position: "absolute", right: -70, top: -40 },
	chips: { marginTop: 8, flexDirection: "row" },
	chip: {
		flex: 1,
		height: 46,
		borderRadius: 10,
		backgroundColor: CARD.chip,
		alignItems: "center",
		justifyContent: "center",
	},
	pair: { marginTop: 20, flexDirection: "row", gap: 12 },
	half: { flex: 1 },
	copy: { marginTop: 22 },
	notes: { gap: 12, paddingHorizontal: 4 },
	note: { flexDirection: "row", justifyContent: "space-between" },
});
