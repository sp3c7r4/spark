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

/** What a payment flow needs from the service: a quote, and a payment that takes the key and the PIN. */
export type PaymentAdapter<
	Req,
	Q extends { totalKobo: number },
	Res extends { status: "successful" | "pending"; transactionId: string },
> = {
	quote: (req: Req) => Promise<Q>;
	pay: (req: Req, idempotencyKey: string, pin: string) => Promise<Res>;
};

const billAdapter: PaymentAdapter<BillRequest, BillQuote, BillResult> = {
	quote: (req) => getApi().bills.quote(req),
	pay: (req, idempotencyKey, pin) =>
		getApi().bills.pay({ ...req, idempotencyKey, pin }),
};

/** Bill payments: Airtime, Data and Electricity. */
export function useBillFlow() {
	return usePaymentFlow(billAdapter);
}

/* @info - One payment from Continue to the result. The service decides the quote and the charge. The PIN is passed straight through and never kept here. One idempotency key belongs to one request: pressing Continue again with the same request reuses it, a changed request gets a new one. */
export function usePaymentFlow<
	Req,
	Q extends { totalKobo: number },
	Res extends { status: "successful" | "pending"; transactionId: string },
>(
	adapter: PaymentAdapter<Req, Q, Res>,
	/* @info - `inline` is for the chat: a pending result stays on the screen as a Pending card instead of opening the transaction, and Back is left to the screen once a result shows. */
	options: { inline?: boolean } = {},
) {
	const { inline = false } = options;
	const router = useRouter();
	const [step, setStep] = useState<Step>("form");
	const [quote, setQuote] = useState<Q | null>(null);
	const [busy, setBusy] = useState(false);
	const [formError, setFormError] = useState<string | null>(null);
	const [reviewError, setReviewError] = useState<string | null>(null);
	const [pinMessage, setPinMessage] = useState<string | null>(null);
	const [locked, setLocked] = useState(false);
	const [result, setResult] = useState<Res | null>(null);
	const [padKey, setPadKey] = useState(0);
	const request = useRef<Req | null>(null);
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
	const start = useCallback(
		async (req: Req) => {
			if (inFlight.current) return;
			inFlight.current = true;
			setBusy(true);
			setFormError(null);
			try {
				const q = await adapter.quote(req);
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
		},
		[adapter],
	);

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
				const r = await adapter.pay(req, idempotencyKey, pin);
				if (!alive.current) return;
				if (r.status === "pending") {
					if (inline) {
						setResult(r);
						setStep("pending");
						return;
					}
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
		[router, clearPad, adapter, inline],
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
			if (!inline && (step === "done" || step === "pending")) {
				router.replace("/");
				return true;
			}
			return false;
		});
		return () => sub.remove();
	}, [step, closePin, decline, router, inline]);

	/** Back to a clean form, for the next message in the chat. */
	const reset = useCallback(() => {
		if (inFlight.current) return;
		setStep("form");
		setQuote(null);
		setResult(null);
		setFormError(null);
		setReviewError(null);
		setPinMessage(null);
		setLocked(false);
	}, []);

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
		reset,
		approve,
		decline,
		closePin,
		submitPin,
	};
}
