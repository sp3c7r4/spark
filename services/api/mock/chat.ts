import { detectNetwork, formatGroups, formatPhone } from "../../../lib/bills";
import { looksSensitive, MAX_CHAT_LENGTH } from "../../../lib/chat";
import { ApiError } from "../errors";
import type {
	ChatConversation,
	ChatDraft,
	ChatOutcome,
	ChatReply,
	ChatSource,
	ChatSummary,
	ChatTurn,
	NetworkId,
} from "../types";
import { BILLS_CATALOG } from "./bills";
import { PEOPLE } from "./transfers";

/** The meter the pretend AI uses when someone says "pay for light". */
const SAVED_METER = "01012233445";

type Deps = {
	enter: () => Promise<void>;
	phone: () => string;
	/** The next photo cannot be read. */
	unreadable: () => boolean;
};

type Content =
	{ kind: "ask"; message: string } | { kind: "draft"; draft: ChatDraft };

const PAGE = 20;

/** "20k" is 20,000 naira, "1.5k" is 1,500, "2m" is 2,000,000. Whole kobo, or null. */
function amountFrom(text: string): number | null {
	const m = text.replace(/,/g, "").match(/(\d+(?:\.\d+)?)\s*(k|m)?\b/i);
	if (!m) return null;
	const unit = (m[2] ?? "").toLowerCase();
	const naira =
		Number(m[1]) * (unit === "k" ? 1_000 : unit === "m" ? 1_000_000 : 1);
	const kobo = Math.round(naira * 100);
	return Number.isSafeInteger(kobo) && kobo > 0 ? kobo : null;
}

const ask = (message: string): Content => ({ kind: "ask", message });
const draft = (d: ChatDraft): Content => ({ kind: "draft", draft: d });

/* @info - A pretend AI that reads a few kinds of sentence. It only drafts: it never moves money and never says what a payment costs. The real one will be a model behind the same call. */
export function createChatMock(d: Deps) {
	const conversations: ChatConversation[] = [];
	let counter = 0;
	const id = (prefix: string) => `${prefix}-${++counter}`;

	const findTurn = (turnId: string) => {
		for (const c of conversations) {
			const turn = c.turns.find((t) => t.id === turnId);
			if (turn) return turn;
		}
		return undefined;
	};

	/** The sentence goes into history only when the service accepted it. */
	function record(
		conversationId: string | undefined,
		said: string,
		source: ChatSource,
		content: Content,
	): ChatReply {
		let conv = conversations.find((c) => c.id === conversationId);
		if (!conv) {
			conv = {
				id: id("chat"),
				title: said.slice(0, 40),
				startedAt: new Date().toISOString(),
				turns: [],
			};
			conversations.push(conv);
		}
		const turn: ChatTurn = {
			id: id("turn"),
			said,
			source,
			outcome: content.kind === "ask" ? "asked" : "abandoned",
		};
		if (content.kind === "ask") turn.question = content.message;
		else {
			turn.amountKobo =
				content.draft.kind === "transfer"
					? content.draft.amountKobo
					: "amountKobo" in content.draft.request
						? content.draft.request.amountKobo
						: undefined;
			turn.name =
				content.draft.kind === "transfer"
					? content.draft.to.name
					: content.draft.title;
		}
		conv.turns.push(turn);
		return { ...content, conversationId: conv.id, turnId: turn.id };
	}

	function parse(said: string): Content {
		const lower = said.toLowerCase();
		const amountKobo = amountFrom(said);

		if (/\b(airtime|recharge)\b/.test(lower)) {
			if (amountKobo === null) return ask("How much airtime should I buy?");
			const phone = d.phone();
			const named = (
				[
					["mtn", "mtn"],
					["glo", "glo"],
					["airtel", "airtel"],
					["9mobile", "t2"],
				] as [string, NetworkId][]
			).find(([word]) => lower.includes(word));
			const network =
				named?.[1] ?? detectNetwork(phone, BILLS_CATALOG.networks)?.id ?? "mtn";
			const info = BILLS_CATALOG.networks.find((n) => n.id === network);
			return draft({
				kind: "bill",
				title: `${info?.name ?? "MTN"} airtime`,
				where: formatPhone(phone),
				request: { kind: "airtime", network, phone, amountKobo },
			});
		}

		if (/\b(light|electricity|power|nepa)\b/.test(lower)) {
			const provider = BILLS_CATALOG.electricity.providers.find((p) =>
				lower.includes(p.name.toLowerCase().split(" ")[0] ?? ""),
			);
			if (!provider) return ask("Which electricity company should I pay?");
			if (amountKobo === null) return ask("How much should I pay?");
			return draft({
				kind: "bill",
				title: `${provider.name} Electric`,
				where: `Prepaid meter ${formatGroups(SAVED_METER)}`,
				request: {
					kind: "electricity",
					provider: provider.id,
					meterType: "prepaid",
					number: SAVED_METER,
					amountKobo,
				},
			});
		}

		if (/\b(send|pay|transfer|give)\b/.test(lower)) {
			const person = PEOPLE.find((p) =>
				p.name
					.toLowerCase()
					.split(" ")
					.some((part) => new RegExp(`\\b${part}\\b`).test(lower)),
			);
			if (!person) {
				return ask(
					"I couldn’t find that person in your recents. Who should I pay?",
				);
			}
			const first = person.name.split(" ")[0];
			if (amountKobo === null)
				return ask(`How much should I send to ${first}?`);
			const note = said
				.match(/\bfor\s+(.+)$/i)?.[1]
				?.trim()
				.slice(0, 40);
			return draft({
				kind: "transfer",
				to: { ...person },
				amountKobo,
				...(note ? { note } : {}),
			});
		}

		return ask("Who should I pay, and how much?");
	}

	const lastOutcome = (c: ChatConversation): ChatOutcome =>
		c.turns[c.turns.length - 1]?.outcome ?? "asked";

	return {
		async interpret({
			text,
			conversationId,
		}: {
			text: string;
			conversationId?: string;
		}): Promise<ChatReply> {
			await d.enter();
			const said = text.trim();
			if (!said || said.length > MAX_CHAT_LENGTH || looksSensitive(said)) {
				throw new ApiError("validation");
			}
			return record(conversationId, said, "text", parse(said));
		},

		/** Stand-in for the server hearing the note: the same sentence every time. */
		async sendVoice({
			audio,
			conversationId,
		}: {
			audio: { uri: string; durationMs: number };
			conversationId?: string;
		}): Promise<ChatReply> {
			await d.enter();
			if (!audio.uri || audio.durationMs <= 0 || audio.durationMs > 60_000) {
				throw new ApiError("validation");
			}
			const content = d.unreadable()
				? ask("I couldn’t catch that. Can you say it again, or type it?")
				: parse("Send 20k to Bukola for the generator repair");
			return record(conversationId, "Voice note", "voice", content);
		},

		async readBill({
			image,
			conversationId,
		}: {
			image: { uri: string; width: number; height: number };
			conversationId?: string;
		}): Promise<ChatReply> {
			await d.enter();
			if (!image.uri || image.width <= 0 || image.height <= 0) {
				throw new ApiError("validation");
			}
			const content = d.unreadable()
				? ask(
						"I couldn’t read that bill. Can you type the provider and amount?",
					)
				: parse("Pay 10k for light, Ikeja Electric");
			return record(conversationId, "Photo of a bill", "photo", content);
		},

		async decline({ turnId }: { turnId: string }): Promise<void> {
			await d.enter();
			const turn = findTurn(turnId);
			if (turn && turn.outcome === "abandoned") turn.outcome = "declined";
		},

		/** Called by the mock pay calls. The outcome comes from the pay result, never from the app. */
		settle(
			turnId: string | undefined,
			result:
				| { status: "successful" | "pending"; transactionId: string }
				| ApiError,
		) {
			const turn = turnId ? findTurn(turnId) : undefined;
			if (!turn) return;
			if (result instanceof ApiError) {
				if (result.kind === "timeout") turn.outcome = "pending";
				else if (result.kind === "rejected") turn.outcome = "failed";
				return;
			}
			turn.outcome = result.status === "successful" ? "sent" : "pending";
			turn.transactionId = result.transactionId;
		},

		history: {
			async list({ cursor }: { cursor?: string } = {}): Promise<{
				items: ChatSummary[];
				next?: string;
			}> {
				await d.enter();
				const all = [...conversations].reverse();
				const from = Number(cursor ?? 0);
				const items = all.slice(from, from + PAGE).map((c) => ({
					id: c.id,
					title: c.title,
					startedAt: c.startedAt,
					outcome: lastOutcome(c),
				}));
				return from + PAGE < all.length
					? { items, next: String(from + PAGE) }
					: { items };
			},
			async get({ id: wanted }: { id: string }): Promise<ChatConversation> {
				await d.enter();
				const c = conversations.find((x) => x.id === wanted);
				if (!c) throw new ApiError("rejected", "We could not find that chat.");
				return JSON.parse(JSON.stringify(c)) as ChatConversation;
			},
			async remove({ id: wanted }: { id: string }): Promise<void> {
				await d.enter();
				const at = conversations.findIndex((x) => x.id === wanted);
				if (at >= 0) conversations.splice(at, 1);
			},
			async clear(): Promise<void> {
				await d.enter();
				conversations.length = 0;
			},
		},
	};
}
