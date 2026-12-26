import { Redirect, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { getApi } from "../../services/api";
import { describeWait } from "../../services/api/errors";
import { getToken } from "../../services/auth-storage";
import { type EndReason, useSession } from "../../stores/session";
import { useTheme } from "../../theme";
import { asApiError } from "../signup/errors";
import { SparkWordmark } from "../spark-wordmark";
import { Button } from "../ui/button";
import { PinDots } from "../ui/pin-dots";
import { PinPad } from "../ui/pin-pad";
import { Screen } from "../ui/screen";
import { SparkLoadingOverlay } from "../ui/spark-loader";
import { Text } from "../ui/text";

/** Long enough to see the last dot fill. Same as the canvas. */
const PAUSE_MS = 280;

const notices: Record<EndReason, string | null> = {
	inactivity:
		"Locked after a period of inactivity. Enter your PIN to continue.",
	unauthorized: "Your session has ended. Enter your PIN to continue.",
	user: null,
};

export function triesCopy(left: number): string {
	return `Wrong PIN. ${left} ${left === 1 ? "try" : "tries"} left.`;
}

/** Log in is only for a remembered user. Anyone else starts from Welcome. */
export function LoginScreen() {
	const status = useSession((s) => s.status);
	/* @info - Only a signed-out device goes to Welcome. Once the PIN is accepted the status is signed-in, and the screen must stay quiet while Home opens. */
	if (status === "signed-out") return <Redirect href="/welcome" />;
	if (status === "signed-in") return null;
	return <LoginStep />;
}

/* @info - The PIN lives in the pad's state and in one call. It is dropped after every attempt, so a failure never leaves it behind. */
function LoginStep() {
	const router = useRouter();
	const { colors } = useTheme();
	const firstName = useSession((s) => s.firstName);
	const notice = useSession((s) => s.notice);
	const [digits, setDigits] = useState(0);
	const [padKey, setPadKey] = useState(0);
	const [message, setMessage] = useState<string | null>(null);
	const [locked, setLocked] = useState(false);
	const [retry, setRetry] = useState(false);
	const [busy, setBusy] = useState(false);
	const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
	const alive = useRef(true);

	useEffect(
		() => () => {
			alive.current = false;
			if (timer.current) clearTimeout(timer.current);
		},
		[],
	);

	const clearPad = () => {
		setDigits(0);
		setPadKey((k) => k + 1);
	};

	async function unlock(pin: string) {
		setBusy(true);
		setRetry(false);
		try {
			const token = await getToken();
			if (!token) {
				await useSession.getState().signOut("user");
				return;
			}
			const result = await getApi().auth.unlock({ token, pin });
			await useSession.getState().signIn(result.profile, result.sessionToken);
			router.replace("/");
		} catch (e) {
			if (!alive.current) return;
			const error = asApiError(e);
			clearPad();
			if (error.kind === "validation" && error.triesLeft !== undefined) {
				setMessage(triesCopy(error.triesLeft));
			} else if (error.kind === "locked") {
				setLocked(true);
				setMessage(
					`Too many wrong PINs. Try again in ${describeWait(error.retryAfterSeconds ?? 0)}.`,
				);
			} else {
				setMessage(error.userMessage);
				setRetry(
					["timeout", "network", "unavailable", "unknown"].includes(error.kind),
				);
			}
		} finally {
			if (alive.current) setBusy(false);
		}
	}

	/* @info - Signing out makes the status signed-out, and LoginScreen sends the user to Welcome. */
	const logOut = () => useSession.getState().signOut("user");

	const name = firstName ?? "";
	const noticeText = notice ? notices[notice] : null;
	return (
		<Screen tone="soft">
			<View style={styles.logo}>
				<SparkWordmark
					width={93}
					animate={false}
					color={colors.text}
					boltColor={colors.accent}
				/>
			</View>
			<Text
				size={28}
				weight={500}
				accessibilityRole="header"
				style={styles.title}
			>
				{name
					? `Welcome back, ${name}\nEnter your PIN`
					: "Welcome back\nEnter your PIN"}
			</Text>
			<View style={styles.notYou}>
				<Text color="textMuted" style={styles.line}>
					{name ? `Not ${name}? ` : "Not you? "}
				</Text>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel="Log out"
					onPress={() => void logOut()}
					style={styles.link}
				>
					<Text weight={500}>Log out</Text>
				</Pressable>
			</View>
			{noticeText ? (
				<Text size={14} color="textMuted" style={styles.notice}>
					{noticeText}
				</Text>
			) : null}
			<View style={styles.dots}>
				<PinDots count={digits} />
			</View>
			<View style={styles.message} accessibilityLiveRegion="polite">
				{message ? (
					<Text size={14} weight={500} color="danger">
						{message}
					</Text>
				) : null}
				{retry ? (
					<Button
						label="Try again"
						variant="soft"
						onPress={() => {
							setMessage(null);
							setRetry(false);
						}}
					/>
				) : (
					<Pressable
						accessibilityRole="button"
						accessibilityLabel="Forgot PIN?"
						onPress={() => router.push("/phone")}
						style={styles.link}
					>
						<Text size={14} weight={500}>
							Forgot PIN?
						</Text>
					</Pressable>
				)}
			</View>
			{busy ? (
				<SparkLoadingOverlay label="Signing you in" caption="Signing you in" />
			) : null}
			<View style={styles.pad}>
				<PinPad
					key={padKey}
					hideDots
					disabled={busy || locked || retry}
					onChange={(value) => {
						setDigits(value.length);
						setMessage(null);
					}}
					onComplete={(pin) => {
						timer.current = setTimeout(() => void unlock(pin), PAUSE_MS);
					}}
				/>
			</View>
		</Screen>
	);
}

const styles = StyleSheet.create({
	logo: { height: 44, justifyContent: "center" },
	title: { marginTop: 16, lineHeight: 36, letterSpacing: -0.56 },
	notYou: { flexDirection: "row", alignItems: "center", marginTop: 8 },
	line: { lineHeight: 24 },
	link: { minHeight: 44, justifyContent: "center" },
	notice: { marginTop: 4 },
	dots: { marginTop: 20 },
	message: {
		marginTop: 4,
		minHeight: 44,
		flexDirection: "row",
		alignItems: "center",
		gap: 8,
		flexWrap: "wrap",
	},
	pad: { marginTop: "auto" },
});
