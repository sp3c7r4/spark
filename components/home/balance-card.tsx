import * as Clipboard from "expo-clipboard";
import { useEffect, useRef, useState } from "react";
import {
	Image,
	Pressable,
	StyleSheet,
	useWindowDimensions,
	View,
} from "react-native";
import { splitKobo } from "../../lib/money";
import { Icon } from "../ui/icon";
import { Text } from "../ui/text";

/* @info - The card artwork is the same in light and dark, so its text colours are fixed here and not theme tokens. */
const CARD = {
	ink: "#0B0B0C",
	onInk: "#FFFFFF",
	soft: "rgba(255,255,255,0.62)",
};

const ART = { width: 1782, height: 883 };

type Props = {
	availableKobo: number;
	accountNumber: string;
	hidden: boolean;
	onToggle: () => void;
};

/** A small WebP, loaded behind the splash screen (see the root layout) so the card never paints without it. */
export const BALANCE_ART = require("../../assets/images/balance-card.webp");

export function BalanceCard({
	availableKobo,
	accountNumber,
	hidden,
	onToggle,
}: Props) {
	const [copied, setCopied] = useState(false);
	/* @info - Height comes from the screen width and the artwork's own proportions (1782 by 883). The screen has 20 points of padding on each side. aspectRatio alone did not size the card inside the scroll view. */
	const { width: screen } = useWindowDimensions();
	const width = screen - 40;
	const height = Math.round((width * ART.height) / ART.width);
	const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
	useEffect(
		() => () => {
			if (timer.current) clearTimeout(timer.current);
		},
		[],
	);

	/* @info - Copy only says "Copied" when the clipboard accepted the number. The number is never logged. */
	async function copy() {
		try {
			await Clipboard.setStringAsync(accountNumber);
		} catch {
			return;
		}
		setCopied(true);
		if (timer.current) clearTimeout(timer.current);
		timer.current = setTimeout(() => setCopied(false), 1800);
	}

	const { whole, fraction } = splitKobo(availableKobo);
	return (
		<View accessibilityLabel="Balance" style={[styles.card, { height }]}>
			<Image
				accessibilityElementsHidden
				importantForAccessibility="no"
				source={BALANCE_ART}
				fadeDuration={0}
				resizeMode="stretch"
				style={[styles.art, { width, height }]}
			/>
			<View style={styles.top}>
				<Text size={14} weight={500} style={{ color: CARD.onInk }}>
					Available balance
				</Text>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel={hidden ? "Show balance" : "Hide balance"}
					onPress={onToggle}
					style={styles.eye}
				>
					<Icon
						name={hidden ? "eye-slash" : "eye-closed"}
						size={hidden ? 20 : 28}
						tint={CARD.onInk}
					/>
				</Pressable>
			</View>
			{/* @info - One line of text with nested sizes, so the naira sign, the whole number and the pence share a baseline. */}
			<Text
				accessibilityLabel={
					hidden ? "Balance hidden" : `${whole}${fraction} naira`
				}
				size={34}
				weight={800}
				style={[styles.amount, { color: CARD.onInk }]}
			>
				<Text size={28} weight={700} style={{ color: CARD.soft }}>
					{"₦\u2005"}
				</Text>
				{hidden ? "••••••" : whole}
				{hidden ? null : (
					<Text size={26} weight={500} style={{ color: CARD.soft }}>
						{fraction}
					</Text>
				)}
			</Text>
			<View style={styles.bottom}>
				<View>
					<Text size={12} weight={500} style={{ color: CARD.onInk }}>
						Account number
					</Text>
					<View
						accessible
						accessibilityRole="image"
						accessibilityLabel={`Account number ${accountNumber.split("").join(" ")}`}
						style={styles.chips}
					>
						{accountNumber.split("").map((digit, i) => (
							// biome-ignore lint/suspicious/noArrayIndexKey: digits repeat, and the position is the identity
							<View key={i} style={styles.chip}>
								<Text size={14} weight={600} style={{ color: CARD.ink }}>
									{digit}
								</Text>
							</View>
						))}
					</View>
				</View>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel={copied ? "Copied" : "Copy account number"}
					onPress={copy}
					style={styles.copy}
				>
					<Icon name={copied ? "check" : "copy"} size={18} tint={CARD.onInk} />
					<Text size={14} weight={500} style={{ color: CARD.onInk }}>
						{copied ? "Copied" : "Copy"}
					</Text>
				</Pressable>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	/* @info - The artwork has its own rounded corners (transparent outside them), so the card is not clipped. Its shape sets the height. */
	art: { position: "absolute", top: 0, left: 0 },
	card: {
		alignSelf: "stretch",
		paddingTop: 13,
		paddingBottom: 21,
		paddingLeft: 22,
		paddingRight: 20,
	},
	top: { flexDirection: "row", alignItems: "center", minHeight: 20 },
	eye: {
		position: "absolute",
		right: -8,
		top: -5,
		width: 44,
		height: 44,
		alignItems: "center",
		justifyContent: "center",
	},
	amount: { height: 40, lineHeight: 40, marginTop: 2 },
	bottom: {
		marginTop: "auto",
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
	},
	chips: { flexDirection: "row", gap: 3, marginTop: 4 },
	chip: {
		width: 17,
		height: 24,
		borderRadius: 6,
		backgroundColor: CARD.soft,
		alignItems: "center",
		justifyContent: "center",
	},
	copy: {
		height: 44,
		flexDirection: "row",
		alignItems: "center",
		gap: 8,
		paddingLeft: 14,
		paddingRight: 18,
		borderRadius: 22,
		backgroundColor: CARD.ink,
	},
});
