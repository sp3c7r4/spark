import { Pressable, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { formatAccountNumber } from "../../lib/account";
import type { AccountDetails } from "../../services/api";
import { useTheme } from "../../theme";
import { BOLT_PATH } from "../spark-wordmark-paths";
import { Icon } from "../ui/icon";
import type { IconName } from "../ui/icons";
import { Text } from "../ui/text";

/* @info - The card is artwork on the accent yellow in both themes, so its two extra colours are fixed here and are not theme tokens. */
const CARD = { bolt: "#FFDA45", white: "#FFFFFF" };

type Props = {
	details: AccountDetails;
	copied: boolean;
	onCopy: () => void;
	onShare: () => void;
};

export function AccountCard({ details, copied, onCopy, onShare }: Props) {
	const { colors } = useTheme();
	return (
		<View
			accessible={false}
			accessibilityLabel="Account details"
			style={[styles.card, { backgroundColor: colors.accent }]}
		>
			<View
				style={styles.bolt}
				importantForAccessibility="no-hide-descendants"
				accessibilityElementsHidden
			>
				<Svg width={228.9} height={400} viewBox="621 0 140.4 245.4">
					<Path d={BOLT_PATH} fill={CARD.bolt} />
				</Svg>
			</View>
			<View style={styles.body}>
				<View>
					<Text size={14} color="onAccent">
						Account number
					</Text>
					<Text size={32} weight={500} color="onAccent" style={styles.number}>
						{formatAccountNumber(details.accountNumber)}
					</Text>
				</View>
				<View>
					<Text size={14} color="onAccent">
						Bank
					</Text>
					<Text weight={500} color="onAccent">
						{details.bankName}
					</Text>
				</View>
				<View>
					<Text size={14} color="onAccent">
						Account name
					</Text>
					<Text weight={500} color="onAccent">
						{details.accountName}
					</Text>
				</View>
				<View style={styles.actions}>
					<CardButton
						label={copied ? "Copied" : "Copy"}
						icon="copy"
						background={colors.onAccent}
						foreground={CARD.white}
						onPress={onCopy}
					/>
					<CardButton
						label="Share"
						icon="share"
						background={CARD.white}
						foreground={colors.onAccent}
						onPress={onShare}
					/>
				</View>
			</View>
		</View>
	);
}

function CardButton({
	label,
	icon,
	background,
	foreground,
	onPress,
}: {
	label: string;
	icon: IconName;
	background: string;
	foreground: string;
	onPress: () => void;
}) {
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={label}
			onPress={onPress}
			style={({ pressed }) => [
				styles.button,
				{ backgroundColor: background },
				pressed && { transform: [{ scale: 0.96 }] },
			]}
		>
			<Icon name={icon} size={20} tint={foreground} />
			<Text weight={500} style={{ color: foreground, letterSpacing: -0.16 }}>
				{label}
			</Text>
		</Pressable>
	);
}

const styles = StyleSheet.create({
	card: {
		overflow: "hidden",
		borderRadius: 32,
		paddingTop: 24,
		paddingHorizontal: 22,
		paddingBottom: 20,
	},
	bolt: { position: "absolute", right: -96, top: -60 },
	body: { gap: 16 },
	number: { lineHeight: 40, letterSpacing: -0.64 },
	actions: { flexDirection: "row", gap: 8, marginTop: 4 },
	button: {
		flex: 1,
		height: 56,
		borderRadius: 28,
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "center",
		gap: 8,
		paddingHorizontal: 20,
	},
});
