import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Share, View } from "react-native";
import type { AccountDetails } from "../../services/api";
import { getApi } from "../../services/api";
import { useSession } from "../../stores/session";
import { Button } from "../ui/button";
import { Confetti } from "../ui/confetti";
import { Screen } from "../ui/screen";
import { ScreenTitle } from "../ui/screen-title";
import { ErrorView, LoadingView } from "../ui/state-views";
import { AccountCard } from "./account-card";
import { asApiError } from "./errors";

type Load =
	| { state: "loading" }
	| { state: "ready"; details: AccountDetails }
	| { state: "error"; message: string };

export function ReadyScreen() {
	const router = useRouter();
	const firstName = useSession((s) => s.profile?.firstName);
	const [load, setLoad] = useState<Load>({ state: "loading" });
	const [copied, setCopied] = useState(false);
	const reset = useRef<ReturnType<typeof setTimeout> | null>(null);

	const fetchDetails = useCallback(async () => {
		setLoad({ state: "loading" });
		try {
			setLoad({ state: "ready", details: await getApi().account.getDetails() });
		} catch (e) {
			setLoad({ state: "error", message: asApiError(e).userMessage });
		}
	}, []);

	useEffect(() => {
		void fetchDetails();
		return () => {
			if (reset.current) clearTimeout(reset.current);
		};
	}, [fetchDetails]);

	async function copy(details: AccountDetails) {
		await Clipboard.setStringAsync(details.accountNumber);
		setCopied(true);
		if (reset.current) clearTimeout(reset.current);
		reset.current = setTimeout(() => setCopied(false), 2500);
	}

	async function share(details: AccountDetails) {
		/* @info - Closing the sheet is not a failure, so nothing is shown for it. */
		await Share.share({
			message: `${details.accountName}, ${details.bankName}, ${details.accountNumber}`,
		}).catch(() => undefined);
	}

	return (
		<Screen
			tone="soft"
			stepLabel="5 of 5"
			footer={<Button label="Go to Home" onPress={() => router.replace("/")} />}
		>
			<ScreenTitle
				title={`You’re in, ${firstName ?? ""}`.replace(/, $/, "")}
				subtitle="This is your Spark account. Share it to get paid."
			/>
			<View style={{ marginTop: 12 }}>
				{load.state === "loading" ? <LoadingView /> : null}
				{load.state === "error" ? (
					<ErrorView message={load.message} onRetry={fetchDetails} />
				) : null}
				{load.state === "ready" ? (
					<AccountCard
						details={load.details}
						copied={copied}
						onCopy={() => copy(load.details)}
						onShare={() => share(load.details)}
					/>
				) : null}
			</View>
			{/* @info - Last, so the burst paints over the card and not behind it. */}
			{load.state === "ready" ? <Confetti /> : null}
		</Screen>
	);
}
