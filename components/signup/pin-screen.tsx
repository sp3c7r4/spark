import { Redirect, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { isWeakPin } from "../../lib/pin";
import { getApi } from "../../services/api";
import { newIdempotencyKey } from "../../services/api/idempotency";
import { useSession } from "../../stores/session";
import { useSignup } from "../../stores/signup";
import { Banner } from "../ui/banner";
import { Button } from "../ui/button";
import { PinDots } from "../ui/pin-dots";
import { PinPad } from "../ui/pin-pad";
import { Screen } from "../ui/screen";
import { ScreenTitle } from "../ui/screen-title";
import { Text } from "../ui/text";
import { asApiError } from "./errors";
import { useSignupGate } from "./use-signup-gate";
import { useStepBack } from "./use-step-back";

/** Long enough to see the last dot fill. Same as the canvas. */
const PAUSE_MS = 280;
const TIMEOUT_MESSAGE =
	"This is taking longer than expected. Your account may already be created. Try again and we will not make a second one.";

type Failure = { message: string; retry: boolean };

export function PinScreen() {
	const allowed = useSignupGate("firstName");
	if (!allowed) return <Redirect href="/phone" />;
	return <PinStep />;
}

/* @info - Create and confirm are two stages of this one screen, so the first PIN never leaves its state: no route, no store. After a timeout or a network failure the confirmed PIN waits in `retryPin` for Try again, and is dropped on success, on a refusal, or when the screen closes. */
function PinStep() {
	const router = useRouter();
	const goBack = useStepBack("/identity");
	const [stage, setStage] = useState<"create" | "confirm">("create");
	const [first, setFirst] = useState("");
	const [digits, setDigits] = useState(0);
	const [padKey, setPadKey] = useState(0);
	const [error, setError] = useState<string | null>(null);
	const [failure, setFailure] = useState<Failure | null>(null);
	const [busy, setBusy] = useState(false);
	const retryPin = useRef<string | null>(null);
	const idempotencyKey = useRef(newIdempotencyKey());
	const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
	const alive = useRef(true);
	const created = useRef(false);

	useEffect(
		() => () => {
			alive.current = false;
			if (timer.current) clearTimeout(timer.current);
			retryPin.current = null;
			/* @info - Cleared once this screen is gone, so the gate cannot redirect a signed-in user while /ready is opening. */
			if (created.current) useSignup.getState().reset();
		},
		[],
	);

	const clearPad = () => {
		setDigits(0);
		setPadKey((k) => k + 1);
	};

	async function createAccount(pin: string) {
		const token = useSignup.getState().token as string;
		setBusy(true);
		setFailure(null);
		try {
			const result = await getApi().auth.createAccount({
				token,
				pin,
				idempotencyKey: idempotencyKey.current,
			});
			retryPin.current = null;
			/* @info - The token goes straight to secure storage inside signIn. Nothing else keeps it. */
			await useSession.getState().signIn(result.profile, result.sessionToken);
			created.current = true;
			router.replace("/ready");
		} catch (e) {
			const error = asApiError(e);
			const unsure = ["timeout", "network", "unavailable", "unknown"].includes(
				error.kind,
			);
			if (unsure) {
				retryPin.current = pin;
				setFailure({
					message:
						error.kind === "timeout" ? TIMEOUT_MESSAGE : error.userMessage,
					retry: true,
				});
			} else {
				retryPin.current = null;
				/* @info - A refused request is over, so the next attempt is a new one with its own key. */
				idempotencyKey.current = newIdempotencyKey();
				if (error.kind === "validation" && error.fields.pin) {
					setStage("create");
					setFirst("");
					setError(error.fields.pin);
					clearPad();
				} else {
					setFailure({ message: error.userMessage, retry: false });
				}
			}
		} finally {
			if (alive.current) setBusy(false);
		}
	}

	function complete(pin: string) {
		if (stage === "create") {
			if (isWeakPin(pin)) {
				setError("That’s too easy to guess. Try another.");
			} else {
				setFirst(pin);
				setStage("confirm");
			}
			clearPad();
			return;
		}
		if (pin !== first) {
			setFirst("");
			setStage("create");
			setError("Those didn’t match. Set your PIN again.");
			clearPad();
			return;
		}
		setFirst("");
		clearPad();
		void createAccount(pin);
	}

	const startAgain = () => {
		useSignup.getState().reset();
		router.replace("/phone");
	};

	const confirming = stage === "confirm";
	return (
		<Screen
			tone="soft"
			onBack={goBack}
			stepLabel="4 of 5"
			footer={
				failure ? (
					<>
						<Banner tone="danger" message={failure.message} />
						{failure.retry ? (
							<Button
								label="Try again"
								variant="accent"
								loading={busy}
								onPress={() => {
									if (retryPin.current) void createAccount(retryPin.current);
								}}
							/>
						) : (
							<Button
								label="Start again"
								variant="accent"
								onPress={startAgain}
							/>
						)}
					</>
				) : null
			}
		>
			<ScreenTitle
				title={confirming ? "Enter it once more" : "Set your PIN"}
				subtitle={
					confirming
						? "Just to be sure you’ll remember it."
						: "You’ll use these 4 digits to log in and approve payments."
				}
			/>
			<View style={styles.dots}>
				<PinDots count={digits} />
			</View>
			<View style={styles.message} accessibilityLiveRegion="polite">
				{error ? (
					<Text size={14} weight={500} color="danger">
						{error}
					</Text>
				) : null}
			</View>
			<View style={styles.pad}>
				<PinPad
					key={padKey}
					hideDots
					disabled={busy || !!failure}
					onChange={(value) => {
						setDigits(value.length);
						setError(null);
					}}
					onComplete={(pin) => {
						timer.current = setTimeout(() => complete(pin), PAUSE_MS);
					}}
				/>
			</View>
		</Screen>
	);
}

const styles = StyleSheet.create({
	dots: { marginTop: 12 },
	message: { minHeight: 44, justifyContent: "center" },
	pad: { marginTop: "auto" },
});
