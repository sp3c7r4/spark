import { useCallback, useEffect, useRef, useState } from "react";
import { Keyboard } from "react-native";
import { looksSensitive, SENSITIVE_TEXT_MESSAGE } from "../../lib/chat";
import { ApiError, getApi } from "../../services/api";
import type { ChatDraft } from "../../services/api/types";
import { type PaymentAdapter, usePaymentFlow } from "../bills/use-bill-flow";

export type ChatQuote = {
	amountKobo: number;
	feeKobo: number;
	stampKobo: number;
	totalKobo: number;
};
export type ChatPaid = {
	status: "successful" | "pending";
	transactionId: string;
	reference: string;
};

/* @info - A draft from the AI is paid through the same calls as the Send and bill screens: the service quotes it, the user approves with the PIN, and the pay call carries an idempotency key. */
const chatAdapter: PaymentAdapter<ChatDraft, ChatQuote, ChatPaid> = {
	quote: async (draft) => {
		if (draft.kind === "transfer") {
			return getApi().transfers.quote({
				bank: draft.to.bank,
				number: draft.to.number,
				amountKobo: draft.amountKobo,
			});
		}
		return { ...(await getApi().bills.quote(draft.request)), stampKobo: 0 };
	},
	pay: (draft, idempotencyKey, pin) => {
		if (draft.kind === "transfer") {
			return getApi().transfers.send({
				bank: draft.to.bank,
				number: draft.to.number,
				amountKobo: draft.amountKobo,
				...(draft.note ? { note: draft.note } : {}),
				idempotencyKey,
				pin,
			});
		}
		return getApi().bills.pay({ ...draft.request, idempotencyKey, pin });
	},
};

const PENDING_NOTICE =
	"Your last payment is still pending. Please don’t send it again. Check Activity for the result.";

export type Stage = "start" | "listening" | "convo";
export type Outcome =
	| { kind: "thinking" }
	| { kind: "ask"; message: string }
	| { kind: "error"; message: string }
	| { kind: "draft"; draft: ChatDraft }
	| { kind: "declined"; draft: ChatDraft };

const asError = (e: unknown) =>
	e instanceof ApiError ? e : new ApiError("unknown");

/* @info - Screen state for the chat: one message at a time, its reply, and the payment flow. Only the sentence goes to the AI. */
export function useChat() {
	const flow = usePaymentFlow(chatAdapter, { inline: true });
	const [stage, setStage] = useState<Stage>("start");
	const [text, setText] = useState("");
	const [turn, setTurn] = useState<{ said: string; voice: boolean } | null>(
		null,
	);
	const [outcome, setOutcome] = useState<Outcome | null>(null);
	const [notice, setNotice] = useState<string | null>(null);
	const [transcript, setTranscript] = useState("");
	const run = useRef(0);
	const listenRun = useRef(0);
	const alive = useRef(true);
	useEffect(() => {
		alive.current = true;
		return () => {
			alive.current = false;
		};
	}, []);

	const { reset: resetFlow, start: startFlow, busy } = flow;

	const send = useCallback(
		async (raw: string, voice = false) => {
			const said = raw.trim();
			if (!said || busy || flow.step === "pending") {
				if (flow.step === "pending") setNotice(PENDING_NOTICE);
				return;
			}
			if (looksSensitive(said)) {
				setNotice(SENSITIVE_TEXT_MESSAGE);
				return;
			}
			setNotice(null);
			Keyboard.dismiss(); // the card and Approve must not sit under the keyboard
			resetFlow();
			const mine = ++run.current;
			setStage("convo");
			setTurn({ said, voice });
			setText("");
			setOutcome({ kind: "thinking" });
			try {
				const reply = await getApi().chat.interpret({ text: said });
				if (!alive.current || mine !== run.current) return;
				if (reply.kind === "ask") {
					setOutcome({ kind: "ask", message: reply.message });
					return;
				}
				setOutcome({ kind: "draft", draft: reply.draft });
				await startFlow(reply.draft);
			} catch (e) {
				if (!alive.current || mine !== run.current) return;
				setOutcome({ kind: "error", message: asError(e).userMessage });
			}
		},
		[busy, flow.step, resetFlow, startFlow],
	);

	const retry = useCallback(() => {
		if (turn) void send(turn.said, turn.voice);
	}, [turn, send]);

	/** Edit: the sentence goes back in the box. */
	const edit = useCallback(() => {
		if (busy) return;
		const said = turn?.said ?? "";
		run.current += 1;
		resetFlow();
		setTurn(null);
		setOutcome(null);
		setStage("start");
		setText(said);
	}, [turn, busy, resetFlow]);

	const decline = useCallback(() => {
		if (outcome?.kind !== "draft" || busy) return;
		resetFlow();
		setOutcome({ kind: "declined", draft: outcome.draft });
	}, [outcome, busy, resetFlow]);

	const listen = useCallback(async () => {
		setNotice(null);
		setTranscript("");
		setStage("listening");
		const mine = ++listenRun.current;
		try {
			const { text: heard } = await getApi().chat.transcribe();
			if (alive.current && mine === listenRun.current) setTranscript(heard);
		} catch (e) {
			if (!alive.current || mine !== listenRun.current) return;
			setStage("start");
			setNotice(asError(e).userMessage);
		}
	}, []);

	const cancelListening = useCallback(() => {
		listenRun.current += 1;
		setTranscript("");
		setStage("start");
	}, []);

	return {
		flow,
		stage,
		text,
		setText: (t: string) => {
			setText(t);
			setNotice(null);
		},
		turn,
		outcome,
		notice,
		transcript,
		send,
		retry,
		edit,
		decline,
		listen,
		cancelListening,
	};
}
