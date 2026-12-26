import * as ImagePicker from "expo-image-picker";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState, Keyboard, Linking } from "react-native";
import { looksSensitive, SENSITIVE_TEXT_MESSAGE } from "../../lib/chat";
import { deleteQuietly } from "../../lib/temp-file";
import { ApiError, getApi } from "../../services/api";
import type {
	ChatDraft,
	ChatReply,
	ChatSource,
} from "../../services/api/types";
import { type PaymentAdapter, usePaymentFlow } from "../bills/use-bill-flow";
import { MAX_RECORDING_SECONDS, useVoice } from "./use-voice";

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

/* @info - A draft from the AI is paid through the same calls as the Send and bill screens: the service quotes it, the user approves with the PIN, and the pay call carries an idempotency key. The chat turn rides along on the pay call (not in the draft) so history shows the outcome and a re-sent sentence keeps its key. */
function makeAdapter(turn: {
	current: string | undefined;
}): PaymentAdapter<ChatDraft, ChatQuote, ChatPaid> {
	return {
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
			const chatTurn = turn.current ? { chatTurn: turn.current } : {};
			if (draft.kind === "transfer") {
				return getApi().transfers.send({
					bank: draft.to.bank,
					number: draft.to.number,
					amountKobo: draft.amountKobo,
					...(draft.note ? { note: draft.note } : {}),
					idempotencyKey,
					pin,
					...chatTurn,
				});
			}
			return getApi().bills.pay({
				...draft.request,
				idempotencyKey,
				pin,
				...chatTurn,
			});
		},
	};
}

const PENDING_NOTICE =
	"Your last payment is still pending. Please don’t send it again. Check Activity for the result.";

export type Stage = "start" | "listening" | "convo";
/** Listening: the microphone is on, or the note is being closed and sent. */
export type Phase = "recording" | "sending";
export type Outcome =
	| { kind: "thinking" }
	| { kind: "ask"; message: string }
	| { kind: "error"; message: string }
	| { kind: "draft"; draft: ChatDraft; turnId: string }
	| { kind: "declined"; draft: ChatDraft };

const asError = (e: unknown) =>
	e instanceof ApiError ? e : new ApiError("unknown");

const IDLE_MS = 30 * 60 * 1000;
/** shortcut: no resize (needs expo-image-manipulator), a size cap instead. */
const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
const MIC_MESSAGE =
	"Spark needs the microphone to hear you. You can turn it on in Settings.";
const CAMERA_MESSAGE =
	"Spark needs the camera to read your bill. You can turn it on in Settings.";

/* @info - Screen state for the chat: one message at a time, its reply, and the payment flow. Only the sentence goes to the AI. A recording or photo is deleted as soon as it has been sent. */
export function useChat() {
	const turnRef = useRef<string | undefined>(undefined);
	const adapter = useMemo(() => makeAdapter(turnRef), []);
	const flow = usePaymentFlow(adapter, { inline: true });
	const {
		seconds,
		start: voiceStart,
		stop: voiceStop,
		cancel: voiceCancel,
	} = useVoice();
	const [stage, setStage] = useState<Stage>("start");
	const [phase, setPhase] = useState<Phase>("recording");
	const [text, setText] = useState("");
	const [turn, setTurn] = useState<{ said: string; source: ChatSource } | null>(
		null,
	);
	const [outcome, setOutcome] = useState<Outcome | null>(null);
	const [notice, setNotice] = useState<string | null>(null);
	const [needsSettings, setNeedsSettings] = useState(false);
	const [photoOpen, setPhotoOpen] = useState(false);
	const sending = useRef(false);
	const run = useRef(0);
	const listenRun = useRef(0);
	const alive = useRef(true);
	const conversation = useRef<{ id: string; at: number } | null>(null);
	useEffect(() => {
		alive.current = true;
		return () => {
			alive.current = false;
		};
	}, []);

	const { reset: resetFlow, start: startFlow, busy } = flow;
	const pending = flow.step === "pending";

	/** Shared by typed, spoken and photo messages. `call` is the only thing that differs. */
	const converse = useCallback(
		async (
			said: string,
			source: ChatSource,
			call: (conversationId: string | undefined) => Promise<ChatReply>,
		) => {
			setNotice(null);
			setNeedsSettings(false);
			Keyboard.dismiss(); // the card and Approve must not sit under the keyboard
			resetFlow();
			const mine = ++run.current;
			setStage("convo");
			setTurn({ said, source });
			setText("");
			setOutcome({ kind: "thinking" });
			try {
				/* The id history groups by: a new one after 30 minutes of quiet. */
				const c = conversation.current;
				const reply = await call(
					c && Date.now() - c.at < IDLE_MS ? c.id : undefined,
				);
				if (!alive.current || mine !== run.current) return;
				conversation.current = { id: reply.conversationId, at: Date.now() };
				turnRef.current = reply.turnId;
				if (reply.kind === "ask") {
					setOutcome({ kind: "ask", message: reply.message });
					return;
				}
				setOutcome({ kind: "draft", draft: reply.draft, turnId: reply.turnId });
				await startFlow(reply.draft);
			} catch (e) {
				if (!alive.current || mine !== run.current) return;
				setOutcome({ kind: "error", message: asError(e).userMessage });
			}
		},
		[resetFlow, startFlow],
	);

	const send = useCallback(
		async (raw: string) => {
			const said = raw.trim();
			if (!said || busy || pending) {
				if (pending) setNotice(PENDING_NOTICE);
				return;
			}
			if (looksSensitive(said)) {
				setNotice(SENSITIVE_TEXT_MESSAGE);
				return;
			}
			await converse(said, "text", (id) =>
				getApi().chat.interpret({
					text: said,
					...(id ? { conversationId: id } : {}),
				}),
			);
		},
		[busy, pending, converse],
	);

	const retry = useCallback(() => {
		if (turn?.source === "text") {
			void send(turn.said);
		} else {
			// A voice note or photo is already deleted, so there is nothing to send again.
			run.current += 1;
			setTurn(null);
			setOutcome(null);
			setStage("start");
		}
	}, [turn, send]);

	/** Edit: the sentence goes back in the box (a voice note or photo has none). */
	const edit = useCallback(() => {
		if (busy) return;
		const said = turn?.source === "text" ? turn.said : "";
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
		void getApi()
			.chat.decline({ turnId: outcome.turnId })
			.catch(() => undefined);
		setOutcome({ kind: "declined", draft: outcome.draft });
	}, [outcome, busy, resetFlow]);

	/** Back to the start with a sentence in the box. Used by Ask again in History. */
	const prefill = useCallback(
		(said: string) => {
			if (busy || pending) return;
			run.current += 1;
			resetFlow();
			setTurn(null);
			setOutcome(null);
			setStage("start");
			setText(said);
		},
		[busy, pending, resetFlow],
	);

	/** New chat: a clean screen and a new conversation. A payment in flight is left alone. */
	const newChat = useCallback(() => {
		if (busy || pending) return;
		conversation.current = null;
		prefill("");
	}, [busy, pending, prefill]);

	const cancelListening = useCallback(() => {
		if (sending.current) return; // the note is already on its way
		listenRun.current += 1;
		void voiceCancel();
		setStage("start");
	}, [voiceCancel]);

	const listen = useCallback(async () => {
		if (pending) return setNotice(PENDING_NOTICE);
		// A card on screen, a payment in flight or a recording already running keeps the microphone off.
		if (
			busy ||
			stage === "listening" ||
			flow.step === "review" ||
			flow.step === "pin"
		)
			return;
		setNotice(null);
		setNeedsSettings(false);
		const mine = ++listenRun.current;
		const started = await voiceStart();
		if (!alive.current || mine !== listenRun.current) {
			if (started === "ok") void voiceCancel();
			return;
		}
		if (started === "denied") {
			setStage("start");
			setNotice(MIC_MESSAGE);
			setNeedsSettings(true);
			return;
		}
		if (started === "error") {
			setStage("start");
			setNotice("I couldn’t start the microphone. Try again.");
			return;
		}
		setPhase("recording");
		setStage("listening");
	}, [voiceStart, voiceCancel, busy, pending, stage, flow.step]);

	/** Stop recording and send the note to the server as it is. The file is deleted once the reply is back. */
	const finishRecording = useCallback(async () => {
		if (stage !== "listening" || phase !== "recording" || sending.current) {
			return;
		}
		sending.current = true;
		setPhase("sending");
		const recording = await voiceStop();
		try {
			if (!recording || !alive.current) {
				if (alive.current) {
					setStage("start");
					setNotice("I couldn’t record that. Try again.");
				}
				return;
			}
			const length = `${Math.floor(recording.durationMs / 60000)}:${String(Math.floor((recording.durationMs % 60000) / 1000)).padStart(2, "0")}`;
			await converse(`Voice note, ${length}`, "voice", (id) =>
				getApi().chat.sendVoice({
					audio: recording,
					...(id ? { conversationId: id } : {}),
				}),
			);
		} finally {
			sending.current = false;
			deleteQuietly(recording?.uri);
		}
	}, [stage, phase, voiceStop, converse]);

	/* A phone call or the app going to the background cancels the recording. */
	useEffect(() => {
		if (stage !== "listening") return;
		const sub = AppState.addEventListener("change", (state) => {
			if (state !== "active") cancelListening();
		});
		return () => sub?.remove();
	}, [stage, cancelListening]);

	/* At 60 seconds the recording stops by itself. */
	useEffect(() => {
		if (
			stage === "listening" &&
			phase === "recording" &&
			seconds >= MAX_RECORDING_SECONDS
		) {
			void finishRecording();
		}
	}, [stage, phase, seconds, finishRecording]);

	const pickPhoto = useCallback(
		async (from: "camera" | "library") => {
			setPhotoOpen(false);
			if (busy || pending) {
				if (pending) setNotice(PENDING_NOTICE);
				return;
			}
			setNotice(null);
			setNeedsSettings(false);
			try {
				if (from === "camera") {
					const { granted } = await ImagePicker.requestCameraPermissionsAsync();
					if (!granted) {
						setNotice(CAMERA_MESSAGE);
						setNeedsSettings(true);
						return;
					}
				}
				const options = {
					mediaTypes: ["images" as const],
					quality: 0.6,
					exif: false,
				};
				const picked =
					from === "camera"
						? await ImagePicker.launchCameraAsync(options)
						: await ImagePicker.launchImageLibraryAsync(options);
				const asset = picked.canceled ? undefined : picked.assets[0];
				if (!asset) return;
				try {
					if (asset.fileSize && asset.fileSize > MAX_PHOTO_BYTES) {
						setNotice("That photo is too large. Try a smaller one.");
						return;
					}
					await converse("Photo of a bill", "photo", async (id) => {
						const reply = await getApi().chat.readBill({
							image: {
								uri: asset.uri,
								width: asset.width,
								height: asset.height,
							},
							...(id ? { conversationId: id } : {}),
						});
						// A photo may only ever draft a bill, whatever the reader says.
						if (reply.kind === "draft" && reply.draft.kind !== "bill") {
							throw new ApiError("unknown");
						}
						return reply;
					});
				} finally {
					deleteQuietly(asset.uri);
				}
			} catch {
				if (alive.current) setNotice("I couldn’t open that. Try again.");
			}
		},
		[busy, pending, converse],
	);

	const stageRef = useRef(stage);
	stageRef.current = stage;
	/** Leaving the tab: a recording is thrown away and the photo sheet closes. */
	const blur = useCallback(() => {
		if (stageRef.current === "listening") cancelListening();
		setPhotoOpen(false);
	}, [cancelListening]);

	const openSettings = useCallback(() => {
		void Linking.openSettings();
	}, []);

	return {
		flow,
		stage,
		phase,
		seconds,
		text,
		setText: (t: string) => {
			setText(t);
			setNotice(null);
		},
		turn,
		outcome,
		notice,
		needsSettings,
		openSettings,
		blur,
		canPrefill: !busy && !pending,
		photoOpen,
		setPhotoOpen,
		send,
		retry,
		edit,
		decline,
		prefill,
		newChat,
		listen,
		finishRecording,
		cancelListening,
		pickPhoto,
	};
}
