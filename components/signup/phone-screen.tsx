import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import { View } from "react-native";
import { formatPhoneInput, parsePhone } from "../../lib/phone";
import { getApi } from "../../services/api";
import { useSignup } from "../../stores/signup";
import { Banner } from "../ui/banner";
import { Button } from "../ui/button";
import { Checkbox } from "../ui/checkbox";
import { Screen } from "../ui/screen";
import { ScreenTitle } from "../ui/screen-title";
import { Text } from "../ui/text";
import { TextField } from "../ui/text-field";
import { asApiError, lockedMessage } from "./errors";
import { useStepBack } from "./use-step-back";

export function PhoneScreen() {
	const router = useRouter();
	const goBack = useStepBack("/welcome");
	const [input, setInput] = useState(() => useSignup.getState().phoneInput);
	const [agreed, setAgreed] = useState(false);
	const [busy, setBusy] = useState(false);
	const [banner, setBanner] = useState<string | null>(null);
	const [fieldError, setFieldError] = useState<string | undefined>();
	const sending = useRef(false);
	const parsed = parsePhone(input);

	const change = (text: string) => {
		setInput(formatPhoneInput(text));
		setFieldError(undefined);
		setBanner(null);
	};

	async function send() {
		if (!parsed || !agreed || sending.current) return;
		sending.current = true;
		setBusy(true);
		setBanner(null);
		setFieldError(undefined);
		try {
			await getApi().auth.requestOtp(parsed.e164);
			useSignup.getState().setPhone(parsed.e164, input);
			router.push("/otp");
		} catch (e) {
			const error = asApiError(e);
			if (error.kind === "validation" && error.fields.phone) {
				setFieldError(error.fields.phone);
			} else if (error.kind === "locked") {
				setBanner(lockedMessage(error, "resend"));
			} else {
				setBanner(error.userMessage);
			}
		} finally {
			sending.current = false;
			setBusy(false);
		}
	}

	return (
		<Screen
			tone="soft"
			onBack={goBack}
			stepLabel="1 of 5"
			footer={
				<>
					{banner ? <Banner tone="danger" message={banner} /> : null}
					<Button
						label="Send code"
						variant="accent"
						disabled={!parsed || !agreed}
						loading={busy}
						onPress={() => void send()}
					/>
				</>
			}
		>
			<ScreenTitle
				title="What’s your phone number?"
				subtitle="We’ll text you a 6-digit code."
			/>
			<View style={{ gap: 20, marginTop: 12 }}>
				<TextField
					label="Phone number"
					prefix="+234"
					fill="surface"
					value={input}
					onChangeText={change}
					keyboardType="phone-pad"
					autoComplete="tel-national"
					textContentType="telephoneNumber"
					error={fieldError}
				/>
				<Checkbox
					checked={agreed}
					onChange={setAgreed}
					label={
						<Text size={14}>
							I agree to the{" "}
							<Text size={14} weight={500}>
								Terms
							</Text>{" "}
							and{" "}
							<Text size={14} weight={500}>
								Privacy Notice
							</Text>
						</Text>
					}
				/>
			</View>
		</Screen>
	);
}
