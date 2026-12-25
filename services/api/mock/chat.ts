import { detectNetwork, formatGroups, formatPhone } from "../../../lib/bills";
import { looksSensitive, MAX_CHAT_LENGTH } from "../../../lib/chat";
import { ApiError } from "../errors";
import type { ChatDraft, ChatReply, NetworkId } from "../types";
import { BILLS_CATALOG } from "./bills";
import { PEOPLE } from "./transfers";

/** The meter the pretend AI uses when someone says "pay for light". */
const SAVED_METER = "01012233445";

type Deps = {
	enter: () => Promise<void>;
	phone: () => string;
};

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

const ask = (message: string): ChatReply => ({ kind: "ask", message });
const draft = (d: ChatDraft): ChatReply => ({ kind: "draft", draft: d });

/* @info - A pretend AI that reads a few kinds of sentence. It only drafts: it never moves money and never says what a payment costs. The real one will be a model behind the same call. */
export function createChatMock(d: Deps) {
	return {
		async interpret({ text }: { text: string }): Promise<ChatReply> {
			await d.enter();
			const said = text.trim();
			if (!said || said.length > MAX_CHAT_LENGTH || looksSensitive(said)) {
				throw new ApiError("validation");
			}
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
					named?.[1] ??
					detectNetwork(phone, BILLS_CATALOG.networks)?.id ??
					"mtn";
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
		},

		async transcribe(): Promise<{ text: string }> {
			await d.enter();
			return { text: "Send 20k to Bukola for the generator repair" };
		},
	};
}
