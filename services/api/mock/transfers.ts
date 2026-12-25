import { formatGroups } from "../../../lib/bills";
import { ApiError } from "../errors";
import type {
	IdRow,
	MoneyRow,
	PersonRow,
	Recipient,
	SendTransferRequest,
	TransactionDetail,
	TransferQuote,
	TransferResult,
	TransferTarget,
} from "../types";

export const BANKS = [
	"Access Bank",
	"Ecobank",
	"Fidelity Bank",
	"First Bank",
	"FCMB",
	"GTBank",
	"Kuda",
	"Moniepoint",
	"OPay",
	"PalmPay",
	"Polaris Bank",
	"Stanbic IBTC",
	"Sterling Bank",
	"UBA",
	"Union Bank",
	"Wema Bank",
	"Zenith Bank",
];

export const PEOPLE: Recipient[] = [
	{ name: "Bukola Salami", bank: "GTBank", number: "0142778903" },
	{ name: "Adaeze Nwosu", bank: "GTBank", number: "0228365147" },
	{ name: "Tunde Bakare", bank: "UBA", number: "2085519364" },
	{ name: "Kelechi Obi", bank: "Zenith Bank", number: "2219034478" },
];

/** Whole kobo. */
const naira = (n: number) => n * 100;
export const MIN_TRANSFER_KOBO = naira(50);
export const MAX_TRANSFER_KOBO = naira(5_000_000);

type Deps = {
	enter: () => Promise<void>;
	controls: { timeoutNext: boolean; pendingNext: boolean };
	getBalance: () => number;
	setBalance: (kobo: number) => void;
	activity: TransactionDetail[];
	verifyPin: (pin: string) => void;
	/** Refuses when the account is frozen or the total is over what is left today. */
	guardSpend: (totalKobo: number) => void;
	remainingToday: () => number;
	me: () => PersonRow;
};

const spaced = (n: string) => `${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6)}`;

/* @info - Fees follow the boards: nothing up to ₦5,000, ₦10 up to ₦50,000, ₦50 above, plus ₦50 stamp duty from ₦10,000. They are worked out here, in the service, never in the app. */
function feesFor(amountKobo: number) {
	const feeKobo =
		amountKobo > naira(50_000)
			? naira(50)
			: amountKobo > naira(5_000)
				? naira(10)
				: 0;
	const stampKobo = amountKobo >= naira(10_000) ? naira(50) : 0;
	return { feeKobo, stampKobo };
}

/* @info - A small pretend bank for sending. One idempotency key charges once, a key that comes back with a different request is refused, and the PIN is checked before a result is replayed. */
export function createTransfersMock(d: Deps) {
	const results = new Map<string, { sig: string; result: TransferResult }>();
	let issued = 100;
	const recents: Recipient[] = [...PEOPLE];

	function lookup({ bank, number }: TransferTarget): string {
		if (!BANKS.includes(bank) || !/^\d{10}$/.test(number)) {
			throw new ApiError("validation", undefined, {
				fields: { number: "Check the account number and the bank." },
			});
		}
		const known = PEOPLE.find((p) => p.number === number && p.bank === bank);
		if (known) return known.name;
		if (number.endsWith("0000")) {
			throw new ApiError("rejected", "We couldn’t find that account.");
		}
		return "Samuel Etim";
	}

	function quote(req: TransferTarget & { amountKobo: number }): TransferQuote {
		lookup(req);
		const { amountKobo } = req;
		if (
			!Number.isSafeInteger(amountKobo) ||
			amountKobo < MIN_TRANSFER_KOBO ||
			amountKobo > MAX_TRANSFER_KOBO
		) {
			throw new ApiError("validation", undefined, {
				fields: { amount: "Enter a valid amount." },
			});
		}
		const { feeKobo, stampKobo } = feesFor(amountKobo);
		const totalKobo = amountKobo + feeKobo + stampKobo;
		d.guardSpend(totalKobo);
		return {
			amountKobo,
			feeKobo,
			stampKobo,
			totalKobo,
			remainingTodayKobo: d.remainingToday(),
		};
	}

	function record(
		req: SendTransferRequest,
		q: TransferQuote,
		status: TransferResult["status"],
	) {
		const name = lookup(req);
		d.setBalance(d.getBalance() - q.totalKobo);
		const when = new Date();
		const yymmdd = `${String(when.getFullYear()).slice(2)}${String(when.getMonth() + 1).padStart(2, "0")}${String(when.getDate()).padStart(2, "0")}`;
		const reference = `SPK-${yymmdd}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
		const digits = (n: number) =>
			Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join("");
		const id = `tx-${++issued}`;
		const note = req.note?.trim().slice(0, 40) || undefined;
		const money: MoneyRow[] = [
			{ label: "Amount", kobo: q.amountKobo },
			q.feeKobo
				? { label: "Transfer fee", kobo: q.feeKobo }
				: { label: "Transfer fee", text: "Free" },
			...(q.stampKobo ? [{ label: "Stamp duty", kobo: q.stampKobo }] : []),
			{ label: "Total", kobo: q.totalKobo },
		];
		const ids: IdRow[] = [
			{ label: "Reference", value: reference },
			{ label: "Session ID", value: `1000022${digits(23)}` },
		];
		d.activity.unshift({
			id,
			kind: "sent",
			name,
			note,
			amountKobo: -q.totalKobo,
			balanceAfterKobo: d.getBalance(),
			status: status === "pending" ? "pending" : "successful",
			createdAt: when.toISOString(),
			bankName: req.bank,
			people: [
				{ label: "To", value: name, sub: `${req.bank}, ${spaced(req.number)}` },
				d.me(),
				...(note ? [{ label: "Note", value: note }] : []),
			],
			money,
			ids,
		});
		const at = recents.findIndex(
			(r) => r.number === req.number && r.bank === req.bank,
		);
		if (at >= 0) recents.splice(at, 1);
		recents.unshift({ name, bank: req.bank, number: req.number });
		return { status, transactionId: id, reference } satisfies TransferResult;
	}

	return {
		banks: async () => {
			await d.enter();
			return [...BANKS];
		},
		recipients: async () => {
			await d.enter();
			return recents.slice(0, 4).map((r) => ({ ...r }));
		},
		lookupAccount: async (target: TransferTarget) => {
			await d.enter();
			return { name: lookup(target) };
		},
		quote: async (req: TransferTarget & { amountKobo: number }) => {
			await d.enter();
			return quote(req);
		},
		send: async (req: SendTransferRequest) => {
			await d.enter();
			if (!req.idempotencyKey) throw new ApiError("validation");
			const { pin, idempotencyKey, ...body } = req;
			const sig = JSON.stringify(body);
			const seen = results.get(idempotencyKey);
			if (seen && seen.sig !== sig) {
				throw new ApiError(
					"rejected",
					"That payment was already used. Please start again.",
				);
			}
			if (seen) {
				d.verifyPin(pin);
				return { ...seen.result };
			}
			const q = quote(req);
			d.verifyPin(pin);
			if (q.totalKobo > d.getBalance()) {
				throw new ApiError("rejected", "That’s more than your balance.");
			}
			const status = d.controls.pendingNext ? "pending" : "successful";
			d.controls.pendingNext = false;
			const result = record(req, q, status);
			results.set(idempotencyKey, { sig, result });
			// A timeout loses the reply but the payment still went through, once.
			if (d.controls.timeoutNext) {
				d.controls.timeoutNext = false;
				throw new ApiError("timeout");
			}
			return { ...result };
		},
	};
}

export { formatGroups };
