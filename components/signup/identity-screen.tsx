import { Redirect, useRouter } from "expo-router";
import { useRef, useState } from "react";
import { View } from "react-native";
import {
	BVN_LENGTH,
	dobMessage,
	formatDobInput,
	isBvn,
	parseDob,
} from "../../lib/identity";
import { getApi } from "../../services/api";
import { useSignup } from "../../stores/signup";
import { Banner } from "../ui/banner";
import { Button } from "../ui/button";
import { Checkbox } from "../ui/checkbox";
import { Screen } from "../ui/screen";
import { ScreenTitle } from "../ui/screen-title";
import { TextField } from "../ui/text-field";
import { asApiError, lockedMessage } from "./errors";
import { useSignupGate } from "./use-signup-gate";
import { useStepBack } from "./use-step-back";

export function IdentityScreen() {
	const allowed = useSignupGate("token");
	if (!allowed) return <Redirect href="/phone" />;
	return <IdentityStep />;
}

function IdentityStep() {
	const router = useRouter();
	const goBack = useStepBack("/otp");
	const [bvn, setBvn] = useState("");
	const [dob, setDob] = useState("");
	const [agreed, setAgreed] = useState(false);
	const [busy, setBusy] = useState(false);
	const [bvnError, setBvnError] = useState<string | undefined>();
	const [banner, setBanner] = useState<string | null>(null);
	const [locked, setLocked] = useState(false);
	const working = useRef(false);

	const date = parseDob(dob, new Date());
	const dateError = date.ok ? undefined : dobMessage(date.error);
	const ready = isBvn(bvn) && date.ok && agreed && !locked;

	async function submit() {
		if (!ready || !date.ok || working.current) return;
		working.current = true;
		const token = useSignup.getState().token as string;
		/* @info - The BVN is taken out of state before the request goes. It is sent this once and never kept, so a failed check means typing it again. */
		const sent = bvn;
		setBvn("");
		setBvnError(undefined);
		setBanner(null);
		setBusy(true);
		try {
			const { firstName } = await getApi().auth.verifyBvn({
				token,
				bvn: sent,
				dateOfBirth: date.iso,
			});
			useSignup.getState().setFirstName(firstName);
			router.push("/pin");
		} catch (e) {
			const error = asApiError(e);
			if (error.kind === "locked") {
				setLocked(true);
				setBanner(lockedMessage(error, "identity"));
			} else if (error.kind === "validation" && error.fields.bvn) {
				setBvnError(error.fields.bvn);
			} else {
				setBanner(error.userMessage);
			}
		} finally {
			working.current = false;
			setBusy(false);
		}
	}

	return (
		<Screen
			scroll
			tone="soft"
			onBack={goBack}
			stepLabel="3 of 5"
			footer={
				<>
					{banner ? <Banner tone="danger" message={banner} /> : null}
					<Button
						label="Check my details"
						variant="accent"
						disabled={!ready}
						loading={busy}
						onPress={() => void submit()}
					/>
				</>
			}
		>
			<ScreenTitle
				title="Confirm it’s you"
				subtitle="We’ll get your name from your BVN. It doesn’t let us see or touch your other bank accounts."
			/>
			<View style={{ gap: 20, marginTop: 12 }}>
				<TextField
					label="BVN"
					fill="surface"
					placeholder="11 digits"
					value={bvn}
					onChangeText={(t) => {
						setBvn(t.replace(/\D/g, "").slice(0, BVN_LENGTH));
						setBvnError(undefined);
					}}
					keyboardType="number-pad"
					autoComplete="off"
					importantForAutofill="no"
					error={bvnError}
					hint="Don’t know it? Dial *565*0# from the number linked to your BVN."
				/>
				<TextField
					label="Date of birth"
					fill="surface"
					placeholder="DD / MM / YYYY"
					value={dob}
					onChangeText={(t) => setDob(formatDobInput(t))}
					keyboardType="number-pad"
					autoComplete="birthdate-full"
					error={dateError}
				/>
				<Checkbox
					checked={agreed}
					onChange={setAgreed}
					label="I agree to Spark using my BVN to get my details"
				/>
			</View>
		</Screen>
	);
}
