import { useEffect, useRef } from "react";
import { Animated, Easing, Pressable, StyleSheet, View } from "react-native";
import { useReduceMotion } from "../../lib/use-reduce-motion";
import { useTheme } from "../../theme";
import { Button } from "../ui/button";
import { Icon } from "../ui/icon";
import { Text } from "../ui/text";

/** The Spark mark and a short line, for questions and notes from the AI. */
export function AssistantLine({ text }: { text: string }) {
	const { colors } = useTheme();
	return (
		<View style={styles.assistant}>
			<View style={[styles.mark, { backgroundColor: colors.accent }]}>
				<Icon name="bolt" size={16} tint={colors.onAccent} />
			</View>
			<Text accessibilityLiveRegion="polite" style={styles.assistantText}>
				{text}
			</Text>
		</View>
	);
}

/** What the user said, on the right. */
export function UserBubble({
	text,
	source,
}: {
	text: string;
	source: "text" | "voice" | "photo";
}) {
	const { colors } = useTheme();
	return (
		<View style={[styles.bubble, { backgroundColor: colors.text }]}>
			{source === "photo" ? (
				<View style={styles.voiceRow}>
					<Icon name="camera" size={14} tint={colors.background} />
					<Text size={14} style={{ color: colors.background, opacity: 0.75 }}>
						From a photo
					</Text>
				</View>
			) : null}
			{source === "voice" ? (
				<View style={styles.voiceRow}>
					<Icon name="mic" size={14} tint={colors.background} />
					<Text style={{ color: colors.background }}>{text}</Text>
				</View>
			) : (
				<Text style={{ color: colors.background }}>{text}</Text>
			)}
		</View>
	);
}

type Row = { label: string; value: string };

export function ReviewCard({
	amount,
	name,
	initials,
	where,
	rows,
	total,
	busy,
	onEdit,
	onDecline,
	onApprove,
}: {
	amount: string;
	name: string;
	initials: string;
	where: string;
	rows: Row[];
	total: string;
	busy: boolean;
	onEdit: () => void;
	onDecline: () => void;
	onApprove: () => void;
}) {
	const { colors } = useTheme();
	return (
		<View
			accessibilityLabel="Payment to approve"
			style={[styles.card, { backgroundColor: colors.surface }]}
		>
			<View style={styles.cardTop}>
				<Text
					size={14}
					weight={500}
					color="textMuted"
					accessibilityRole="header"
				>
					Review payment
				</Text>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel="Edit"
					disabled={busy}
					onPress={onEdit}
					hitSlop={8}
					style={styles.edit}
				>
					<Text size={14} weight={500}>
						Edit
					</Text>
				</Pressable>
			</View>
			<Text size={24} weight={500} style={styles.tabular}>
				{amount}
			</Text>
			<View style={styles.who}>
				<View
					style={[styles.avatar, { backgroundColor: colors.surfaceSubtle }]}
				>
					<Text size={14} weight={500}>
						{initials}
					</Text>
				</View>
				<View style={styles.flex}>
					<Text weight={500}>{name}</Text>
					<Text size={14} color="textMuted">
						{where}
					</Text>
				</View>
			</View>
			<View style={styles.rows}>
				{rows.map((r) => (
					<View key={r.label} style={styles.between}>
						<Text size={14} color="textMuted">
							{r.label}
						</Text>
						<Text size={14} style={styles.tabular}>
							{r.value}
						</Text>
					</View>
				))}
				<View style={styles.between}>
					<Text weight={500}>Total</Text>
					<Text weight={500} style={styles.tabular}>
						{total}
					</Text>
				</View>
			</View>
			<View style={styles.pair}>
				<View style={styles.flex}>
					<Button
						label="Decline"
						variant="soft"
						compact
						disabled={busy}
						onPress={onDecline}
					/>
				</View>
				<View style={styles.flex}>
					<Button
						label="Approve"
						variant="accent"
						compact
						disabled={busy}
						onPress={onApprove}
					/>
				</View>
			</View>
		</View>
	);
}

export type ResultKind = "sent" | "pending" | "declined";

export function ResultCard({
	kind,
	amount,
	to,
	details,
	onShare,
}: {
	kind: ResultKind;
	amount: string;
	to: string;
	/** Total, time and reference for Sent and Pending. */
	details?: Row[];
	onShare?: () => void;
}) {
	const { colors } = useTheme();
	const label =
		kind === "sent" ? "Sent" : kind === "pending" ? "Pending" : "Declined";
	const tint =
		kind === "sent"
			? colors.success
			: kind === "declined"
				? colors.danger
				: colors.onAccent;
	return (
		<View
			style={[
				styles.card,
				styles.resultCard,
				{ backgroundColor: colors.surface },
			]}
		>
			<View
				accessibilityRole="header"
				style={[
					styles.status,
					kind === "pending" && { backgroundColor: colors.accent },
				]}
			>
				<Icon
					name={
						kind === "sent"
							? "check-circle"
							: kind === "pending"
								? "clock"
								: "x-circle"
					}
					size={20}
					tint={tint}
				/>
				<Text weight={500} style={{ color: tint }}>
					{label}
				</Text>
			</View>
			<Text size={24} weight={500} style={styles.tabular}>
				{amount}
			</Text>
			<Text>{`to ${to}`}</Text>
			{details?.length ? (
				<View style={styles.rows}>
					{details.map((r) => (
						<View key={r.label} style={styles.between}>
							<Text size={14} color="textMuted">
								{r.label}
							</Text>
							<Text size={14}>{r.value}</Text>
						</View>
					))}
				</View>
			) : null}
			{kind === "pending" ? (
				<Text>
					<Text weight={500}>Please don’t send it again.</Text>
					{" The bank hasn’t confirmed yet. We’ll notify you when it does."}
				</Text>
			) : null}
			{kind === "declined" ? (
				<Text color="textMuted">No money left your account.</Text>
			) : null}
			{kind === "sent" && onShare ? (
				<View style={styles.shareGap}>
					<Button
						label="Share receipt"
						variant="soft"
						compact
						icon="share"
						onPress={onShare}
					/>
				</View>
			) : null}
		</View>
	);
}

const HEIGHTS = [
	10, 18, 28, 16, 34, 22, 12, 26, 36, 20, 30, 14, 24, 34, 18, 10, 22, 28, 14,
	20, 10,
];

/** Moving bars while listening. Still when Reduce Motion is on. */
export function Waveform() {
	const { colors } = useTheme();
	const reduce = useReduceMotion();
	const value = useRef(new Animated.Value(1)).current;
	useEffect(() => {
		if (reduce) {
			value.setValue(1);
			return;
		}
		const loop = Animated.loop(
			Animated.sequence([
				Animated.timing(value, {
					toValue: 0.45,
					duration: 900,
					easing: Easing.inOut(Easing.ease),
					useNativeDriver: true,
				}),
				Animated.timing(value, {
					toValue: 1,
					duration: 900,
					easing: Easing.inOut(Easing.ease),
					useNativeDriver: true,
				}),
			]),
		);
		loop.start();
		return () => loop.stop();
	}, [reduce, value]);
	return (
		<View
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
			style={styles.wave}
		>
			{HEIGHTS.map((h, i) => (
				<Animated.View
					// biome-ignore lint/suspicious/noArrayIndexKey: fixed decorative bars
					key={i}
					style={{
						width: 4,
						height: h,
						borderRadius: 2,
						backgroundColor: colors.text,
						transform: [
							{ scaleY: i % 2 ? value : Animated.subtract(1.45, value) },
						],
					}}
				/>
			))}
		</View>
	);
}

const styles = StyleSheet.create({
	flex: { flex: 1 },
	shareGap: { marginTop: 6 },
	edit: {
		minHeight: 36,
		minWidth: 44,
		alignItems: "flex-end",
		justifyContent: "center",
	},
	tabular: { fontVariant: ["tabular-nums"] },
	assistant: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
	mark: {
		width: 28,
		height: 28,
		borderRadius: 14,
		alignItems: "center",
		justifyContent: "center",
	},
	assistantText: { flex: 1, paddingTop: 2 },
	bubble: {
		alignSelf: "flex-end",
		maxWidth: 260,
		paddingVertical: 8,
		paddingHorizontal: 14,
		borderRadius: 20,
	},
	voiceRow: {
		flexDirection: "row",
		alignItems: "center",
		gap: 6,
		marginBottom: 2,
	},
	card: {
		borderRadius: 24,
		paddingTop: 4,
		paddingHorizontal: 16,
		paddingBottom: 14,
		gap: 2,
	},
	resultCard: { paddingTop: 14, gap: 4 },
	cardTop: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		minHeight: 36,
	},
	who: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 4 },
	avatar: {
		width: 36,
		height: 36,
		borderRadius: 18,
		alignItems: "center",
		justifyContent: "center",
	},
	rows: { marginTop: 8, gap: 4 },
	between: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
	pair: { flexDirection: "row", gap: 8, marginTop: 10 },
	status: {
		flexDirection: "row",
		alignItems: "center",
		alignSelf: "flex-start",
		gap: 8,
		borderRadius: 20,
		paddingVertical: 4,
		paddingRight: 12,
	},
	wave: {
		flex: 1,
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "center",
		gap: 4,
	},
});
