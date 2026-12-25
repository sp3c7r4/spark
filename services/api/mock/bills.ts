import { formatGroups, formatPhone } from "../../../lib/bills";
import { ApiError } from "../errors";
import type {
	ActivityKind,
	BillNetwork,
	BillQuote,
	BillRequest,
	BillResult,
	BillsCatalog,
	DataPlan,
	IdRow,
	MoneyRow,
	PayBillRequest,
	PersonRow,
	TransactionDetail,
} from "../types";

const PLANS: [DataPlan["period"], string, string, number][] = [
	["daily", "110MB", "1 day", 100],
	["daily", "500MB", "1 day", 350],
	["daily", "1GB", "1 day", 500],
	["weekly", "1GB", "7 days", 800],
	["weekly", "3GB", "7 days", 1500],
	["weekly", "6GB", "7 days", 2500],
	["monthly", "3GB", "30 days", 2000],
	["monthly", "7GB", "30 days", 3500],
	["monthly", "15GB", "30 days", 6500],
];
const plans = (net: string): DataPlan[] =>
	PLANS.map(([period, size, validity, naira]) => ({
		id: `${net}-${period}-${size}`,
		size,
		validity,
		period,
		priceKobo: naira * 100,
	}));
const split = (s: string) => s.split(" ");

const NETWORKS: BillNetwork[] = [
	{
		id: "mtn",
		name: "MTN",
		prefixes: split(
			"0703 0704 0706 0803 0806 0810 0813 0814 0816 0903 0906 0913 0916",
		),
		plans: plans("mtn"),
	},
	{
		id: "airtel",
		name: "Airtel",
		prefixes: split("0701 0708 0802 0808 0812 0901 0902 0904 0907 0912"),
		plans: plans("airtel"),
	},
	{
		id: "glo",
		name: "Glo",
		prefixes: split("0705 0805 0807 0811 0815 0905 0915"),
		plans: plans("glo"),
	},
	{
		id: "t2",
		name: "T2",
		prefixes: split("0809 0817 0818 0908 0909"),
		plans: plans("t2"),
	},
];

const PROVIDERS = [
	["ikeja", "Ikeja"],
	["eko", "Eko"],
	["ibadan", "Ibadan"],
	["portharcourt", "Port Harcourt"],
	["kaduna", "Kaduna"],
	["abuja", "Abuja"],
	["benin", "Benin"],
	["enugu", "Enugu"],
	["jos", "Jos"],
	["kano", "Kano"],
	["yola", "Yola"],
].map(([id, name]) => ({ id: id as string, name: name as string }));

/** Whole kobo. */
const naira = (n: number) => n * 100;

export const BILLS_CATALOG: BillsCatalog = {
	networks: NETWORKS,
	airtime: {
		minKobo: naira(50),
		quickKobo: [100, 200, 500, 1000, 2000, 5000].map(naira),
	},
	electricity: {
		minKobo: naira(1000),
		quickKobo: [2000, 5000, 10000].map(naira),
		providers: PROVIDERS,
	},
};

export const PAY_LOCK_KEY = "pay";

type Deps = {
	enter: () => Promise<void>;
	controls: { timeoutNext: boolean; pendingNext: boolean };
	getBalance: () => number;
	setBalance: (kobo: number) => void;
	activity: TransactionDetail[];
	/** Checks the PIN, counts wrong ones and locks. Throws an ApiError. */
	verifyPin: (pin: string) => void;
	/** Refuses when the account is frozen or the total is over what is left today. */
	guardSpend: (totalKobo: number) => void;
	me: () => PersonRow;
};

function describe(req: BillRequest, d: Deps) {
	if (req.kind === "electricity") {
		const provider = BILLS_CATALOG.electricity.providers.find(
			(p) => p.id === req.provider,
		);
		if (!provider) {
			throw new ApiError("validation", undefined, {
				fields: { provider: "Choose a provider." },
			});
		}
		return { provider, network: undefined, plan: undefined };
	}
	const network = NETWORKS.find((n) => n.id === req.network);
	if (!network) {
		throw new ApiError("validation", undefined, {
			fields: { network: "Choose a network." },
		});
	}
	const plan =
		req.kind === "data"
			? network.plans.find((p) => p.id === req.planId)
			: undefined;
	if (req.kind === "data" && !plan) {
		throw new ApiError("validation", undefined, {
			fields: { plan: "Choose a plan." },
		});
	}
	void d;
	return { provider: undefined, network, plan };
}

function amountOf(req: BillRequest, plan?: DataPlan): number {
	return req.kind === "data" ? (plan?.priceKobo ?? 0) : req.amountKobo;
}

/* @info - A small pretend bank. Prices and minimums come from the catalog, there is no fee, a wrong PIN counts toward a lock, and one idempotency key charges once. */
export function createBillsMock(d: Deps) {
	const results = new Map<string, { sig: string; result: BillResult }>();
	let issued = 10;

	function quote(req: BillRequest): BillQuote {
		const { plan } = describe(req, d);
		const amountKobo = amountOf(req, plan);
		const min =
			req.kind === "electricity"
				? BILLS_CATALOG.electricity.minKobo
				: BILLS_CATALOG.airtime.minKobo;
		if (
			!Number.isSafeInteger(amountKobo) ||
			amountKobo <= 0 ||
			(req.kind !== "data" && amountKobo < min)
		) {
			throw new ApiError("validation", undefined, {
				fields: { amount: "Enter a valid amount." },
			});
		}
		const phoneOk = req.kind === "electricity" || /^\d{11}$/.test(req.phone);
		const numberOk =
			req.kind !== "electricity" ||
			new RegExp(`^\\d{${req.meterType === "prepaid" ? 11 : 10}}$`).test(
				req.number,
			);
		if (!phoneOk || !numberOk) {
			throw new ApiError("validation", undefined, {
				fields: { number: "Check the number and try again." },
			});
		}
		d.guardSpend(amountKobo);
		return { amountKobo, feeKobo: 0, totalKobo: amountKobo };
	}

	function record(req: PayBillRequest, status: BillResult["status"]) {
		const { provider, network, plan } = describe(req, d);
		const q = quote(req);
		d.setBalance(d.getBalance() - q.totalKobo);
		const when = new Date();
		const yymmdd = `${String(when.getFullYear()).slice(2)}${String(when.getMonth() + 1).padStart(2, "0")}${String(when.getDate()).padStart(2, "0")}`;
		const reference = `SPK-${yymmdd}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
		const id = `tx-${++issued}`;
		const kind: ActivityKind = req.kind;
		const prepaid = req.kind === "electricity" && req.meterType === "prepaid";
		const token = prepaid
			? Array.from({ length: 20 }, () => Math.floor(Math.random() * 10)).join(
					"",
				)
			: undefined;
		const units = prepaid
			? `${(q.totalKobo / 100 / 225).toFixed(1)} kWh`
			: undefined;
		const fee: MoneyRow =
			q.feeKobo === 0
				? { label: "Fee", text: "Free" }
				: { label: "Fee", kobo: q.feeKobo };
		let name: string;
		let note: string;
		let people: PersonRow[];
		let money: MoneyRow[];
		if (req.kind === "electricity") {
			name = `${provider?.name} Electric`;
			note = prepaid ? "Prepaid meter" : "Postpaid account";
			people = [
				{
					label: "Provider",
					value: name,
					sub: prepaid ? "Prepaid" : "Postpaid",
				},
				{
					label: prepaid ? "Meter number" : "Account number",
					value: formatGroups(req.number),
				},
				d.me(),
			];
			money = [
				prepaid && units
					? { label: "Units", text: units }
					: { label: "Amount", kobo: q.amountKobo },
				fee,
				{ label: "Total", kobo: q.totalKobo },
			];
		} else if (req.kind === "airtime") {
			name = `${network?.name} airtime`;
			note = formatPhone(req.phone);
			people = [
				{ label: "Phone number", value: formatPhone(req.phone) },
				{ label: "Network", value: network?.name ?? "" },
				d.me(),
			];
			money = [
				{ label: "Airtime", kobo: q.amountKobo },
				fee,
				{ label: "Total", kobo: q.totalKobo },
			];
		} else {
			name = `${network?.name} data`;
			note = `${plan?.size} for ${plan?.validity}`;
			people = [
				{ label: "Phone number", value: formatPhone(req.phone) },
				{ label: "Network", value: network?.name ?? "" },
				{
					label: "Data plan",
					value: plan?.size ?? "",
					sub: `Valid for ${plan?.validity}`,
				},
			];
			money = [
				{ label: "Data", kobo: q.amountKobo },
				fee,
				{ label: "Total", kobo: q.totalKobo },
			];
		}
		const ids: IdRow[] = [
			...(token
				? [
						{
							label: "Meter token",
							value: formatGroups(token),
							copyValue: token,
						},
					]
				: []),
			{ label: "Reference", value: reference },
		];
		d.activity.unshift({
			id,
			kind,
			name,
			note,
			amountKobo: -q.totalKobo,
			balanceAfterKobo: d.getBalance(),
			status: status === "pending" ? "pending" : "successful",
			createdAt: when.toISOString(),
			people,
			money,
			ids,
		});
		const result: BillResult = {
			status,
			transactionId: id,
			reference,
			...(token ? { token } : {}),
			...(units ? { units } : {}),
		};
		return result;
	}

	return {
		catalog: async () => {
			await d.enter();
			return structuredCloneSafe(BILLS_CATALOG);
		},
		lookupCustomer: async (r: {
			provider: string;
			meterType: "prepaid" | "postpaid";
			number: string;
		}) => {
			await d.enter();
			const length = r.meterType === "prepaid" ? 11 : 10;
			if (!new RegExp(`^\\d{${length}}$`).test(r.number)) {
				throw new ApiError("validation", undefined, {
					fields: { number: "Check the number and try again." },
				});
			}
			if (r.number.startsWith("0000")) {
				throw new ApiError("rejected", "We couldn’t find that meter.");
			}
			return { name: "Satar Sarafa", area: "Ikeja, Lagos" };
		},
		quote: async (req: BillRequest) => {
			await d.enter();
			return quote(req);
		},
		pay: async (req: PayBillRequest) => {
			await d.enter();
			const { pin, idempotencyKey, ...body } = req;
			const sig = JSON.stringify(body);
			const seen = results.get(idempotencyKey);
			// A key that comes back with a different request is a mistake, not a retry.
			if (seen && seen.sig !== sig) {
				throw new ApiError(
					"rejected",
					"That payment was already used. Please start again.",
				);
			}
			// A result that is already known is replayed after the PIN check, with no new charge.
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
			const result = record(req, status);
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

const structuredCloneSafe = <T>(v: T): T => JSON.parse(JSON.stringify(v));
