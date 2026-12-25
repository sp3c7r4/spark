import { StyleSheet, View } from "react-native";
import { formatKobo } from "../../lib/money";
import type { BillQuote } from "../../services/api/types";
import { useTheme } from "../../theme";
import { Button } from "../ui/button";
import { Text } from "../ui/text";
import { BillSheet } from "./bill-sheet";
import { Line2, Logo } from "./bill-ui";

type Props = {
	visible: boolean;
	quote: BillQuote | null;
	what: string;
	who: string;
	logo: { id: string; name: string };
	error: string | null;
	onDecline: () => void;
	onApprove: () => void;
};

/* @info - Every figure here is the quote the service returned. The screen adds nothing up. */
export function ReviewSheet({
	visible,
	quote,
	what,
	who,
	logo,
	error,
	onDecline,
	onApprove,
}: Props) {
	const { colors } = useTheme();
	return (
		<BillSheet visible={visible} label="Review payment" onClose={onDecline}>
			{quote ? (
				<>
					<Text size={14} weight={500} color="textMuted">
						Review payment
					</Text>
					<Text size={32} weight={500} style={styles.total}>
						{formatKobo(quote.totalKobo)}
					</Text>
					<View style={styles.what}>
						<Logo id={logo.id} name={logo.name} size={44} />
						<View style={styles.whatText}>
							<Text weight={500}>{what}</Text>
							<Text size={14} color="textMuted">
								{who}
							</Text>
						</View>
					</View>
					<View style={styles.rows}>
						<Line2 label="Amount" value={formatKobo(quote.amountKobo)} muted />
						<Line2 label="Fee" value={formatKobo(quote.feeKobo)} muted />
						<Line2 label="Total" value={formatKobo(quote.totalKobo)} big />
					</View>
					{error ? (
						<Text
							size={14}
							weight={500}
							style={[styles.error, { color: colors.danger }]}
							accessibilityLiveRegion="polite"
						>
							{error}
						</Text>
					) : null}
					<View style={styles.buttons}>
						<View style={styles.half}>
							<Button label="Decline" variant="soft" onPress={onDecline} />
						</View>
						<View style={styles.half}>
							<Button label="Approve" variant="accent" onPress={onApprove} />
						</View>
					</View>
				</>
			) : null}
		</BillSheet>
	);
}

const styles = StyleSheet.create({
	total: { marginTop: 4 },
	what: { marginTop: 14, flexDirection: "row", alignItems: "center", gap: 12 },
	whatText: { flex: 1 },
	rows: { marginTop: 20, gap: 8 },
	error: { marginTop: 16 },
	buttons: { marginTop: 24, flexDirection: "row", gap: 8 },
	half: { flex: 1 },
});
