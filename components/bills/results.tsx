import * as Clipboard from "expo-clipboard";
import { useEffect, useRef, useState } from "react";
import { ScrollView, StatusBar, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { tokenLines } from "../../lib/bills";
import { useTheme } from "../../theme";
import { Button } from "../ui/button";
import { Icon } from "../ui/icon";
import { Screen } from "../ui/screen";
import { Text } from "../ui/text";
import { Line2, Tear } from "./bill-ui";

type AirtimeDoneProps = {
	title: string;
	phone: string;
	big: string;
	bigNote: string;
	network: string;
	paid: string;
	onHome: () => void;
	onShare: () => void;
};

/* @info - The yellow result for airtime and data. */
export function AirtimeDone({
	title,
	phone,
	big,
	bigNote,
	network,
	paid,
	onHome,
	onShare,
}: AirtimeDoneProps) {
	const { colors } = useTheme();
	return (
		<SafeAreaView style={[styles.fill, { backgroundColor: colors.accent }]}>
			<StatusBar barStyle="dark-content" />
			<ScrollView contentContainerStyle={styles.doneContent}>
				<Text
					size={34}
					weight={700}
					accessibilityRole="header"
					style={[styles.doneTitle, { color: colors.onAccent }]}
				>
					{title}
				</Text>
				<Text size={18} style={[styles.sub, { color: colors.onAccent }]}>
					{"It’s on "}
					<Text size={18} weight={500} style={{ color: colors.onAccent }}>
						{phone}
					</Text>
					{" now."}
				</Text>
				<View
					accessibilityLabel="Receipt"
					style={[styles.receipt, { backgroundColor: colors.surface }]}
				>
					<View style={styles.receiptTop}>
						<Text size={34} weight={800} style={styles.big}>
							{big}
						</Text>
						<Text size={18} weight={500} style={styles.bigNote}>
							{bigNote}
						</Text>
					</View>
					<Tear color={colors.hairline} notch={colors.accent} />
					<View style={styles.receiptRows}>
						<RowBold label="Phone number" value={phone} />
						<RowBold label="Network" value={network} />
						<RowBold label="You paid" value={paid} />
					</View>
				</View>
				<View style={styles.doneButtons}>
					<Button label="Back to Home" variant="primary" onPress={onHome} />
					<Button
						label="Share receipt"
						variant="ghost"
						icon="share"
						onPress={onShare}
					/>
				</View>
			</ScrollView>
		</SafeAreaView>
	);
}

function RowBold({ label, value }: { label: string; value: string }) {
	return (
		<View style={styles.rowBold}>
			<Text size={16} color="textMuted">
				{label}
			</Text>
			<Text size={16} weight={600} align="right">
				{value}
			</Text>
		</View>
	);
}

type ElectricityDoneProps = {
	paid: string;
	what: string;
	number: string;
	token?: string;
	units?: string;
	onHome: () => void;
	onShare: () => void;
};

/* @info - The result for electricity. A prepaid payment shows the token, which is copied on request, never logged and never part of the shared receipt. */
export function ElectricityDone({
	paid,
	what,
	number,
	token,
	units,
	onHome,
	onShare,
}: ElectricityDoneProps) {
	const { colors } = useTheme();
	const [copied, setCopied] = useState(false);
	const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
	useEffect(
		() => () => {
			if (timer.current) clearTimeout(timer.current);
		},
		[],
	);
	async function copy() {
		if (!token) return;
		try {
			await Clipboard.setStringAsync(token);
		} catch {
			return;
		}
		setCopied(true);
		if (timer.current) clearTimeout(timer.current);
		timer.current = setTimeout(() => setCopied(false), 1800);
	}
	const lines = token ? tokenLines(token) : null;
	return (
		<Screen
			scroll
			tone="soft"
			testID="electricity-done"
			footer={
				<View style={styles.footerButtons}>
					<Button label="Done" variant="accent" onPress={onHome} />
					<Button
						label="Share receipt"
						variant="soft"
						icon="share"
						onPress={onShare}
					/>
				</View>
			}
		>
			<View style={[styles.checkCircle, { backgroundColor: colors.accent }]}>
				<Icon name="check" size={28} tint={colors.onAccent} />
			</View>
			<Text size={28} weight={500} accessibilityRole="header">
				Payment successful
			</Text>
			<Text size={18} color="textMuted">
				<Text size={18} weight={500}>
					{paid}
				</Text>
				{" of "}
				<Text size={18} weight={500}>
					{what}
				</Text>
				{" for "}
				<Text size={18} weight={500}>
					{number}
				</Text>
				{token ? ". Enter this token on your meter." : "."}
			</Text>
			{lines ? (
				<View
					accessibilityLabel="Electricity token"
					style={[styles.tokenCard, { backgroundColor: colors.surface }]}
				>
					<Text size={14} weight={500} color="textMuted">
						Your token
					</Text>
					<Text
						size={24}
						weight={500}
						accessibilityLabel={`Token ${token?.split("").join(" ")}`}
						style={styles.token}
					>
						{`${lines[0]}\n${lines[1]}`}
					</Text>
					<View style={styles.tokenRows}>
						{units ? <Line2 label="Units" value={units} muted /> : null}
						<Line2 label="Meter" value={number} muted />
					</View>
					<View style={styles.copyWrap}>
						<Button
							label={copied ? "Copied" : "Copy token"}
							variant="primary"
							icon={copied ? "check" : "copy"}
							onPress={() => void copy()}
						/>
					</View>
				</View>
			) : null}
		</Screen>
	);
}

/* @info - Shown when the reply to a payment never came. The payment may have gone through, so the words never say it failed. */
export function PendingView({
	onHome,
	onActivity,
}: {
	onHome: () => void;
	onActivity: () => void;
}) {
	return (
		<Screen
			tone="soft"
			testID="payment-pending"
			footer={
				<View style={styles.footerButtons}>
					<Button label="Back to Home" variant="accent" onPress={onHome} />
					<Button label="View activity" variant="soft" onPress={onActivity} />
				</View>
			}
		>
			<Text
				size={28}
				weight={500}
				accessibilityRole="header"
				style={styles.pendingTitle}
			>
				Payment pending
			</Text>
			<Text size={18} color="textMuted">
				We’re confirming this payment. Please don’t pay again. You’ll see the
				result in Activity.
			</Text>
		</Screen>
	);
}

const styles = StyleSheet.create({
	fill: { flex: 1 },
	doneContent: { flexGrow: 1, padding: 20, paddingTop: 36 },
	doneTitle: { fontSize: 40, lineHeight: 44, letterSpacing: -1.2 },
	sub: { marginTop: 8 },
	receipt: { marginTop: 28, borderRadius: 28, overflow: "hidden" },
	receiptTop: { padding: 22, paddingTop: 24, paddingBottom: 26 },
	big: { fontSize: 60, lineHeight: 64, letterSpacing: -2.4 },
	bigNote: { marginTop: 6 },
	receiptRows: { padding: 22, paddingTop: 24, paddingBottom: 26, gap: 18 },
	rowBold: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
	doneButtons: { marginTop: "auto", paddingTop: 28, gap: 4 },
	footerButtons: { gap: 8 },
	checkCircle: {
		width: 56,
		height: 56,
		borderRadius: 28,
		alignItems: "center",
		justifyContent: "center",
		marginTop: 24,
	},
	tokenCard: { marginTop: 12, borderRadius: 32, padding: 20 },
	token: { marginTop: 6, letterSpacing: -0.5 },
	tokenRows: { marginTop: 16, gap: 8 },
	copyWrap: { marginTop: 18 },
	pendingTitle: { marginTop: 40 },
});
