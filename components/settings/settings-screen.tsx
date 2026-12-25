import Constants from "expo-constants";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { initials } from "../../lib/date";
import { formatKobo } from "../../lib/money";
import { getApi } from "../../services/api";
import { useSession } from "../../stores/session";
import { useTheme } from "../../theme";
import { SparkWordmark } from "../spark-wordmark";
import { Icon } from "../ui/icon";
import type { IconName } from "../ui/icons";
import { Screen } from "../ui/screen";
import { Text } from "../ui/text";

function Row({
	icon,
	title,
	subtitle,
	onPress,
	danger,
}: {
	icon: IconName;
	title: string;
	subtitle?: string;
	onPress: () => void;
	danger?: boolean;
}) {
	const { colors } = useTheme();
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
			onPress={onPress}
			style={styles.row}
		>
			<View
				style={[
					styles.disc,
					{ backgroundColor: danger ? colors.danger : colors.surfaceSubtle },
				]}
			>
				<Icon name={icon} size={20} tint={danger ? "#FFFFFF" : colors.text} />
			</View>
			<View style={styles.rowText}>
				<Text weight={500}>{title}</Text>
				{subtitle ? (
					<Text size={14} color="textMuted">
						{subtitle}
					</Text>
				) : null}
			</View>
			{danger ? null : (
				<Icon name="chevron-right" size={16} color="textMuted" />
			)}
		</Pressable>
	);
}

export function SettingsScreen() {
	const router = useRouter();
	const { colors } = useTheme();
	const profile = useSession((s) => s.profile);
	const [limitText, setLimitText] = useState<string | null>(null);

	/* @info - The limit is only a line of text here, read again each time the tab is shown so a change made on the limit screen appears. If it cannot be loaded the row stays and still opens the limit screen. */
	useFocusEffect(
		useCallback(() => {
			let alive = true;
			getApi()
				.limits.get()
				.then((l) => {
					if (alive) setLimitText(`${formatKobo(l.dailyKobo, true)} a day`);
				})
				.catch(() => undefined);
			return () => {
				alive = false;
			};
		}, []),
	);

	const name = profile ? `${profile.firstName} ${profile.lastName}` : "";
	const frozen = profile?.accountState === "frozen";
	return (
		<Screen scroll tone="soft" testID="settings">
			<Text size={24} weight={500} accessibilityRole="header">
				Settings
			</Text>
			<View style={[styles.card, { backgroundColor: colors.surface }]}>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel={`${name}, Edit profile`}
					onPress={() => router.push("/profile")}
					style={styles.row}
				>
					<View style={[styles.avatar, { backgroundColor: colors.accent }]}>
						<Text size={18} weight={600} style={{ color: colors.onAccent }}>
							{initials(name)}
						</Text>
					</View>
					<View style={styles.rowText}>
						<Text size={18} weight={500}>
							{name}
						</Text>
						<Text size={14} color="textMuted">
							Edit profile
						</Text>
					</View>
					<Icon name="chevron-right" size={16} color="textMuted" />
				</Pressable>
			</View>
			<View style={[styles.card, { backgroundColor: colors.surface }]}>
				<Row
					icon="gauge"
					title="Transfer limit"
					subtitle={limitText ?? undefined}
					onPress={() => router.push("/limit")}
				/>
				<Row
					icon="snowflake"
					title="Freeze account"
					subtitle={
						frozen ? "Your account is frozen" : "Stop all outgoing payments"
					}
					onPress={() => router.push("/freeze")}
				/>
			</View>
			<View style={[styles.card, { backgroundColor: colors.surface }]}>
				<Row
					icon="sign-out"
					title="Log out"
					danger
					onPress={() => void useSession.getState().signOut("user")}
				/>
			</View>
			<View style={styles.foot}>
				<SparkWordmark width={87} animate={false} color={colors.textMuted} />
				<Text size={12} color="textMuted">
					{`Version ${Constants.expoConfig?.version ?? "1.0.0"}`}
				</Text>
			</View>
			<View style={styles.spacer} />
		</Screen>
	);
}

const styles = StyleSheet.create({
	card: { borderRadius: 28, paddingHorizontal: 16, paddingVertical: 4 },
	row: {
		flexDirection: "row",
		alignItems: "center",
		gap: 12,
		minHeight: 64,
		paddingVertical: 10,
	},
	rowText: { flex: 1 },
	disc: {
		width: 40,
		height: 40,
		borderRadius: 20,
		alignItems: "center",
		justifyContent: "center",
	},
	avatar: {
		width: 56,
		height: 56,
		borderRadius: 28,
		alignItems: "center",
		justifyContent: "center",
	},
	foot: { alignItems: "center", gap: 8, paddingTop: 20 },
	spacer: { height: 100 },
});
