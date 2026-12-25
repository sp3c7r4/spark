import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { BackHandler } from "react-native";
import { ApiError, getApi } from "../../services/api";
import { describeWait } from "../../services/api/errors";
import { newIdempotencyKey } from "../../services/api/idempotency";
import type {
	BillQuote,
	BillRequest,
	BillResult,
} from "../../services/api/types";
import { triesCopy } from "../login/login-screen";

export type Step = "form" | "review" | "pin" | "done" | "pending";

const asError = (e: unknown) =>
	e instanceof ApiError ? e : new ApiError("unknown");

/* @info - One bill payment from Continue to the result. The service decides the quote and the charge. The PIN is passed straight through and never kept here. One idempotency key belongs to one request: pressing Continue again with the same request reuses it, a changed request gets a new one. */
export function useBillFlow() {
	const router = useRouter();
	const [step, setStep] = useState<Step>("form");
	const [quote, setQuote] = useState<BillQuote | null>(null);
	const [busy, setBusy] = useState(false);
	const [formError, setFormError] = useState<string | null>(null);
	const [reviewError, setReviewError] = useState<string | null>(null);
	const [pinMessage, setPinMessage] = useState<string | null>(null);
	const [locked, setLocked] = useState(false);
	const [result, setResult] = useState<BillResult | null>(null);
	const [padKey, setPadKey] = useState(0);
	const request = useRef<BillRequest | null>(null);
	const key = useRef<{ sig: string; value: string } | null>(null);
	const inFlight = useRef(false);
	const alive = useRef(true);

	/* @info - A payment already sent when the screen closes (the inactivity lock, say) is not lost: the service has it, and Activity is where the user sees the result. The screen just stops updating itself. */
	useEffect(() => {
		alive.current = true;
		return () => {
			alive.current = false;
		};
	}, []);

	const clearPad = useCallback(() => setPadKey((k) => k + 1), []);

	/** Asks for the quote, then opens Review. */
	const start = useCallback(async (req: BillRequest) => {
		if (inFlight.current) return;
		inFlight.current = true;
		setBusy(true);
		setFormError(null);
		try {
			const q = await getApi().bills.quote(req);
			if (!alive.current) return;
			const sig = JSON.stringify(req);
			if (key.current?.sig !== sig) {
				key.current = { sig, value: newIdempotencyKey() };
			}
			request.current = req;
			setQuote(q);
			setReviewError(null);
			setStep("review");
		} catch (e) {
			if (alive.current) setFormError(asError(e).userMessage);
		} finally {
			inFlight.current = false;
			if (alive.current) setBusy(false);
		}
	}, []);

	const approve = useCallback(() => {
		setPinMessage(null);
		setLocked(false);
		clearPad();
		setStep("pin");
	}, [clearPad]);

	const decline = useCallback(() => {
		setReviewError(null);
		setStep("form");
	}, []);

	const closePin = useCallback(() => {
		if (inFlight.current) return;
		clearPad();
		setStep("review");
	}, [clearPad]);

	/** The fourth digit calls this. Sends the payment once. */
	const submitPin = useCallback(
		async (pin: string) => {
			const req = request.current;
			const idempotencyKey = key.current?.value;
			if (!req || !idempotencyKey || inFlight.current) return;
			inFlight.current = true;
			setBusy(true);
			setPinMessage(null);
			try {
				const r = await getApi().bills.pay({ ...req, idempotencyKey, pin });
				if (!alive.current) return;
				if (r.status === "pending") {
					router.replace(`/transaction/${encodeURIComponent(r.transactionId)}`);
					return;
				}
				// The payment is done. A later identical purchase is a new one.
				key.current = null;
				setResult(r);
				setStep("done");
			} catch (e) {
				if (!alive.current) return;
				const error = asError(e);
				clearPad();
				if (error.kind === "validation" && error.triesLeft !== undefined) {
					setPinMessage(triesCopy(error.triesLeft));
				} else if (error.kind === "locked") {
					setLocked(true);
					setPinMessage(
						`Too many wrong PINs. Try again in ${describeWait(error.retryAfterSeconds ?? 0)}.`,
					);
				} else if (error.kind === "timeout") {
					setStep("pending");
				} else {
					setReviewError(
						error.kind === "rejected"
							? `${error.userMessage} No money left your account.`
							: error.userMessage,
					);
					setStep("review");
				}
			} finally {
				inFlight.current = false;
				if (alive.current) setBusy(false);
			}
		},
		[router, clearPad],
	);

	/** Android Back: one step back, and off a result it leaves for Home. */
	useEffect(() => {
		const sub = BackHandler.addEventListener("hardwareBackPress", () => {
			if (step === "pin") {
				if (!inFlight.current) closePin();
				return true;
			}
			if (step === "review") {
				decline();
				return true;
			}
			if (step === "done" || step === "pending") {
				router.replace("/");
				return true;
			}
			return false;
		});
		return () => sub.remove();
	}, [step, closePin, decline, router]);

	return {
		step,
		quote,
		busy,
		formError,
		reviewError,
		pinMessage,
		locked,
		result,
		padKey,
		start,
		approve,
		decline,
		closePin,
		submitPin,
	};
}
