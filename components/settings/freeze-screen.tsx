import { useRouter } from "expo-router";
import { useCallback } from "react";
import { StyleSheet, View } from "react-native";
import { getApi } from "../../services/api";
import type { Profile } from "../../services/api/types";
import { useSession } from "../../stores/session";
import { useTheme } from "../../theme";
import { BillHeader } from "../bills/bill-ui";
import { PinSheet } from "../bills/pin-sheet";
import { Button } from "../ui/button";
import { Icon } from "../ui/icon";
import type { IconName } from "../ui/icons";
import { Screen } from "../ui/screen";
import { Text } from "../ui/text";
import { usePinAction } from "./use-pin-action";

function Point({
	icon,
	title,
	note,
}: {
	icon: IconName;
	title: string;
	note: string;
}) {
	const { colors } = useTheme();
	return (
		<View style={styles.point}>
			<View style={[styles.disc, { backgroundColor: colors.surfaceSubtle }]}>
				<Icon name={icon} size={20} />
			</View>
			<View style={styles.pointText}>
				<Text weight={500}>{title}</Text>
				<Text size={14} color="textMuted">
					{note}
				</Text>
			</View>
		</View>
	);
}

export function FreezeScreen() {
	const router = useRouter();
	const { colors } = useTheme();
	const frozen = useSession((s) => s.profile?.accountState === "frozen");
	const done = useCallback(
		(p: Profile) => useSession.getState().setProfile(p),
		[],
	);
	const freeze = usePinAction(
		useCallback((pin: string) => getApi().account.freeze({ pin }), []),
		done,
	);
	const thaw = usePinAction(
		useCallback((pin: string) => getApi().account.unfreeze({ pin }), []),
		done,
	);
	const action = frozen ? thaw : freeze;
	const toSettings = () =>
		router.canGoBack() ? router.back() : router.replace("/settings");

	return (
		<Screen
			scroll
			tone="soft"
			testID="freeze"
			footer={
				<View style={styles.buttons}>
					{action.failure ? (
						<Text
							size={14}
							weight={500}
							style={{ color: colors.danger }}
							accessibilityLiveRegion="polite"
						>
							{action.failure}
						</Text>
					) : null}
					<Button
						label={frozen ? "Unfreeze account" : "Freeze account"}
						variant="accent"
						onPress={action.start}
					/>
					<Button
						label={frozen ? "Back to Settings" : "Cancel"}
						variant="ghost"
						onPress={toSettings}
					/>
				</View>
			}
		>
			<BillHeader title="Freeze account" onBack={toSettings} />
			<View style={styles.top}>
				<View
					style={[
						styles.big,
						{ backgroundColor: frozen ? colors.accent : colors.surface },
					]}
				>
					<Icon
						name="snowflake"
						size={32}
						tint={frozen ? colors.onAccent : colors.text}
					/>
				</View>
				<Text
					size={28}
					weight={500}
					accessibilityRole="header"
					style={styles.title}
				>
					{frozen ? "Your account is frozen" : "Freeze your account?"}
				</Text>
				<Text color="textMuted">
					{frozen
						? "No money can leave until you unfreeze it."
						: "Do this if you’ve lost your phone or see a payment you don’t recognise."}
				</Text>
			</View>
			<View style={[styles.card, { backgroundColor: colors.surface }]}>
				{frozen ? (
					<Point
						icon="lock"
						title="To unfreeze"
						note="We’ll ask for your PIN"
					/>
				) : (
					<Point
						icon="arrow-up-right"
						title="Payments out stop"
						note="Transfers, airtime and electricity"
					/>
				)}
				<Point
					icon="arrow-down-left"
					title="You can still receive"
					note="Money sent to you comes in as normal"
				/>
			</View>
			<PinSheet
				visible={action.open}
				total=""
				what=""
				subtitle={
					frozen ? "To unfreeze your account" : "To freeze your account"
				}
				message={action.message}
				locked={action.locked}
				busy={action.busy}
				padKey={action.padKey}
				onComplete={(p) => void action.submit(p)}
				onClose={action.close}
			/>
		</Screen>
	);
}

const styles = StyleSheet.create({
	buttons: { gap: 8 },
	top: { marginTop: 12, gap: 8 },
	big: {
		width: 72,
		height: 72,
		borderRadius: 36,
		alignItems: "center",
		justifyContent: "center",
	},
	title: { marginTop: 12 },
	card: {
		borderRadius: 28,
		paddingVertical: 20,
		paddingHorizontal: 16,
		gap: 20,
	},
	point: { flexDirection: "row", alignItems: "center", gap: 14 },
	pointText: { flex: 1 },
	disc: {
		width: 44,
		height: 44,
		borderRadius: 22,
		alignItems: "center",
		justifyContent: "center",
	},
});
