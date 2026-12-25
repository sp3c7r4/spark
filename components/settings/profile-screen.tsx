import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { formatPhone } from "../../lib/bills";
import { initials } from "../../lib/date";
import { ApiError, getApi } from "../../services/api";
import { useSession } from "../../stores/session";
import { useTheme } from "../../theme";
import { BillHeader, Field } from "../bills/bill-ui";
import { Button } from "../ui/button";
import { Icon } from "../ui/icon";
import { Screen } from "../ui/screen";
import { Text } from "../ui/text";

/** Same shape the service checks. A hint only: the service decides. */
const looksLikeEmail = (s: string) =>
	/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());

function ReadOnly({
	label,
	value,
	note,
}: {
	label: string;
	value: string;
	note: string;
}) {
	const { colors } = useTheme();
	return (
		<View style={styles.gap6}>
			<Text size={14} weight={500}>
				{label}
			</Text>
			<View
				accessible
				accessibilityLabel={`${label}, ${value}. Cannot be changed here.`}
				style={[styles.locked, { backgroundColor: colors.fillSoft }]}
			>
				<Text>{value}</Text>
				<Icon name="lock" size={20} color="textMuted" />
			</View>
			<Text size={12} color="textMuted">
				{note}
			</Text>
		</View>
	);
}

export function ProfileScreen() {
	const router = useRouter();
	const { colors } = useTheme();
	const profile = useSession((s) => s.profile);
	const [saved, setSaved] = useState({
		nickname: profile?.nickname ?? profile?.firstName ?? "",
		email: profile?.email ?? "",
	});
	const [nickname, setNickname] = useState(saved.nickname);
	const [email, setEmail] = useState(saved.email);
	const [busy, setBusy] = useState(false);
	const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(
		null,
	);

	const emailOk = looksLikeEmail(email);
	const dirty =
		!!nickname.trim() &&
		emailOk &&
		(nickname.trim() !== saved.nickname || email.trim() !== saved.email);
	const name = profile ? `${profile.firstName} ${profile.lastName}` : "";

	async function save() {
		if (busy || !dirty) return;
		setBusy(true);
		setMessage(null);
		try {
			const next = await getApi().account.updateProfile({
				nickname: nickname.trim(),
				email: email.trim(),
			});
			useSession.getState().setProfile(next);
			setSaved({ nickname: next.nickname ?? "", email: next.email ?? "" });
			setNickname(next.nickname ?? "");
			setEmail(next.email ?? "");
			setMessage({ text: "Changes saved", ok: true });
		} catch (e) {
			const error = e instanceof ApiError ? e : new ApiError("unknown");
			const field = Object.values(error.fields)[0];
			setMessage({ text: field ?? error.userMessage, ok: false });
		} finally {
			setBusy(false);
		}
	}

	return (
		<Screen
			scroll
			tone="soft"
			testID="profile"
			footer={
				<View style={styles.gap8}>
					<Text
						size={14}
						weight={500}
						align="center"
						accessibilityLiveRegion="polite"
						style={[
							styles.msg,
							{ color: message?.ok ? colors.success : colors.danger },
						]}
					>
						{message?.text ?? ""}
					</Text>
					<Button
						label="Save changes"
						variant="accent"
						disabled={!dirty}
						loading={busy}
						onPress={() => void save()}
					/>
				</View>
			}
		>
			<BillHeader
				title="Edit profile"
				onBack={() =>
					router.canGoBack() ? router.back() : router.replace("/")
				}
			/>
			<View style={styles.avatarWrap}>
				<View style={[styles.avatar, { backgroundColor: colors.accent }]}>
					<Text size={32} weight={600} style={{ color: colors.onAccent }}>
						{initials(name)}
					</Text>
				</View>
			</View>
			<View style={styles.fields}>
				<Field
					label="What should we call you?"
					value={nickname}
					onChangeText={(t) => {
						setNickname(t);
						setMessage(null);
					}}
					placeholder="Your name"
					numeric={false}
					maxLength={30}
				/>
				<View style={styles.gap6}>
					<Field
						label="Email"
						value={email}
						onChangeText={(t) => {
							setEmail(t);
							setMessage(null);
						}}
						placeholder="you@example.com"
						numeric={false}
					/>
					{email.trim() && !emailOk ? (
						<Text size={14} style={{ color: colors.danger }}>
							Enter a valid email.
						</Text>
					) : null}
				</View>
				<ReadOnly
					label="Full name"
					value={name}
					note="This matches your BVN. Contact Help to correct it."
				/>
				<View style={styles.gap6}>
					<Text size={14} weight={500}>
						Phone number
					</Text>
					<View
						accessible
						accessibilityLabel={`Phone number, ${formatPhone(profile?.phone ?? "")}. Cannot be changed here.`}
						style={[styles.locked, { backgroundColor: colors.fillSoft }]}
					>
						<Text>{formatPhone(profile?.phone ?? "")}</Text>
						<Icon name="lock" size={20} color="textMuted" />
					</View>
				</View>
			</View>
		</Screen>
	);
}

const styles = StyleSheet.create({
	avatarWrap: { alignItems: "center", marginTop: 4 },
	avatar: {
		width: 104,
		height: 104,
		borderRadius: 52,
		alignItems: "center",
		justifyContent: "center",
	},
	fields: { gap: 16 },
	gap6: { gap: 6 },
	gap8: { gap: 8 },
	locked: {
		height: 56,
		borderRadius: 18,
		paddingHorizontal: 16,
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
	},
	msg: { minHeight: 20 },
});
