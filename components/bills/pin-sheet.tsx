import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTheme } from "../../theme";
import { PinDots } from "../ui/pin-dots";
import { PinPad } from "../ui/pin-pad";
import { Text } from "../ui/text";
import { BillSheet } from "./bill-sheet";

type Props = {
	visible: boolean;
	total: string;
	what: string;
	/** Replaces the default "total for what" line. */
	subtitle?: string;
	message: string | null;
	locked: boolean;
	busy: boolean;
	padKey: number;
	onComplete: (pin: string) => void;
	onClose: () => void;
};

/* @info - The PIN is typed on the pad and goes to `onComplete` once. Only the number of digits is kept here, for the dots. A failure remounts the pad (new `padKey`), which clears it. */
export function PinSheet({
	visible,
	total,
	what,
	subtitle,
	message,
	locked,
	busy,
	padKey,
	onComplete,
	onClose,
}: Props) {
	const { colors } = useTheme();
	const [digits, setDigits] = useState(0);
	return (
		<BillSheet visible={visible} label="Enter your PIN" onClose={onClose}>
			<Text size={20} weight={500} align="center" accessibilityRole="header">
				Enter your PIN
			</Text>
			<Text size={14} color="textMuted" align="center" style={styles.sub}>
				{subtitle ?? `${total} for ${what}`}
			</Text>
			<View style={styles.dots}>
				<PinDots count={digits} tone="subtle" center />
			</View>
			<View style={styles.message} accessibilityLiveRegion="polite">
				{message ? (
					<Text
						size={14}
						weight={500}
						align="center"
						style={{ color: colors.danger }}
					>
						{message}
					</Text>
				) : null}
			</View>
			<PinPad
				key={padKey}
				hideDots
				disabled={busy || locked}
				onChange={(v) => setDigits(v.length)}
				onComplete={(v) => {
					setDigits(0);
					onComplete(v);
				}}
			/>
		</BillSheet>
	);
}

const styles = StyleSheet.create({
	sub: { marginTop: 4, marginBottom: 16 },
	dots: { alignItems: "center" },
	message: { minHeight: 28, justifyContent: "center", marginTop: 4 },
});
