import { Redirect, useRouter } from "expo-router";
import { useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { displayPhone } from "../../lib/phone";
import { formatClock, useCountdown } from "../../lib/use-countdown";
import { getApi } from "../../services/api";
import { useSignup } from "../../stores/signup";
import { Button } from "../ui/button";
import { CodeInput } from "../ui/code-input";
import { Screen } from "../ui/screen";
import { ScreenTitle } from "../ui/screen-title";
import { Text } from "../ui/text";
import { asApiError, lockedMessage } from "./errors";
import { useSignupGate } from "./use-signup-gate";
import { useStepBack } from "./use-step-back";

const CODE_LENGTH = 6;
const RESEND_SECONDS = 60;

export function CodeScreen() {
	const allowed = useSignupGate("phone");
	if (!allowed) return <Redirect href="/phone" />;
	return <CodeStep />;
}

function CodeStep() {
	const router = useRouter();
	const goBack = useStepBack("/phone");
	const phone = useSignup((s) => s.phone) as string;
	const [code, setCode] = useState("");
	const [busy, setBusy] = useState(false);
	const [message, setMessage] = useState<string | null>(null);
	const [locked, setLocked] = useState(false);
	const [noMoreCodes, setNoMoreCodes] = useState(false);
	const { remaining, restart } = useCountdown(RESEND_SECONDS);
	const working = useRef(false);

	async function submit() {
		if (code.length !== CODE_LENGTH || locked || working.current) return;
		working.current = true;
		/* @info - The code is taken out of state before the request goes, so it is not held while waiting. */
		const entered = code;
		setCode("");
		setMessage(null);
		setBusy(true);
		try {
			const { token } = await getApi().auth.verifyOtp({ phone, code: entered });
			useSignup.getState().setVerified(token);
			router.push("/identity");
		} catch (e) {
			const error = asApiError(e);
			if (error.kind === "locked") {
				setLocked(true);
				setMessage(lockedMessage(error, "code"));
			} else {
				setMessage(error.fields.code ?? error.userMessage);
			}
		} finally {
			working.current = false;
			setBusy(false);
		}
	}

	async function resend() {
		if (working.current) return;
		working.current = true;
		setCode("");
		setMessage(null);
		try {
			const { resendInSeconds } = await getApi().auth.requestOtp(phone);
			restart(resendInSeconds);
		} catch (e) {
			const error = asApiError(e);
			if (error.kind === "locked") {
				setNoMoreCodes(true);
				setMessage(lockedMessage(error, "resend"));
			} else {
				setMessage(error.userMessage);
			}
		} finally {
			working.current = false;
		}
	}

	return (
		<Screen
			tone="soft"
			onBack={goBack}
			stepLabel="2 of 5"
			footer={
				<Button
					label="Continue"
					variant="accent"
					disabled={code.length !== CODE_LENGTH || locked}
					loading={busy}
					onPress={() => void submit()}
				/>
			}
		>
			<ScreenTitle
				title="Enter the code"
				subtitle={`Sent to ${displayPhone(phone)}.`}
			/>
			<View style={styles.field}>
				<CodeInput
					label="6-digit code"
					value={code}
					onChange={(digits) => {
						setCode(digits);
						setMessage(null);
					}}
					length={CODE_LENGTH}
					disabled={locked}
					autoFocus
				/>
			</View>
			{message ? (
				<Text
					size={14}
					weight={500}
					color="danger"
					accessibilityLiveRegion="polite"
				>
					{message}
				</Text>
			) : null}
			{noMoreCodes ? null : remaining > 0 ? (
				<Text size={14} color="textMuted">
					{`Resend code in ${formatClock(remaining)}`}
				</Text>
			) : (
				<Pressable
					accessibilityRole="button"
					accessibilityLabel="Resend code"
					onPress={() => void resend()}
					style={styles.resend}
				>
					<Text size={14} weight={500}>
						Resend code
					</Text>
				</Pressable>
			)}
		</Screen>
	);
}

const styles = StyleSheet.create({
	field: { marginTop: 12 },
	resend: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
});
