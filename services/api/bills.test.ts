import type { ApiError } from "./errors";
import { createApi } from "./index";
import { createMockApi } from "./mock";
import type { PayBillRequest } from "./types";
import { resetUnauthorized } from "./unauthorized";

const fresh = () => createMockApi({ delayMs: 0 });
const PIN = "4829";
const airtime = (over: Partial<PayBillRequest> = {}): PayBillRequest =>
	({
		kind: "airtime",
		network: "mtn",
		phone: "08035550142",
		amountKobo: 100_000,
		idempotencyKey: "key-1",
		pin: PIN,
		...over,
	}) as PayBillRequest;
const power = (over: Partial<PayBillRequest> = {}): PayBillRequest =>
	({
		kind: "electricity",
		provider: "ikeja",
		meterType: "prepaid",
		number: "45120098773",
		amountKobo: 1_000_000,
		idempotencyKey: "key-p",
		pin: PIN,
		...over,
	}) as PayBillRequest;
const balance = async (c = fresh()) =>
	(await c.api.account.getBalance()).availableKobo;

describe("bills catalog", () => {
	it("lists networks with prefixes and plans, in whole kobo", async () => {
		const cat = await fresh().api.bills.catalog();
		expect(cat.networks.map((n) => n.id)).toEqual([
			"mtn",
			"airtel",
			"glo",
			"t2",
		]);
		expect(cat.networks[0]?.prefixes).toContain("0803");
		expect(cat.networks[0]?.plans).toHaveLength(9);
		for (const n of cat.networks)
			for (const p of n.plans)
				expect(Number.isSafeInteger(p.priceKobo)).toBe(true);
		expect(cat.airtime.minKobo).toBe(5000);
		expect(cat.electricity.minKobo).toBe(100_000);
		expect(cat.electricity.providers).toHaveLength(11);
	});

	it("hands back a copy", async () => {
		const c = fresh();
		const cat = await c.api.bills.catalog();
		cat.networks.length = 0;
		expect((await c.api.bills.catalog()).networks).toHaveLength(4);
	});
});

describe("bills quote", () => {
	it("adds the fee to the amount", async () => {
		const q = await fresh().api.bills.quote(airtime());
		expect(q.totalKobo).toBe(q.amountKobo + q.feeKobo);
		expect(q.amountKobo).toBe(100_000);
	});

	it("prices data from the plan, not from the caller", async () => {
		const c = fresh();
		const cat = await c.api.bills.catalog();
		const plan = cat.networks[0]?.plans[4];
		const q = await c.api.bills.quote({
			kind: "data",
			network: "mtn",
			phone: "08035550142",
			planId: plan?.id ?? "",
		});
		expect(q.amountKobo).toBe(plan?.priceKobo);
	});

	it.each([
		["below the minimum", airtime({ amountKobo: 4000 })],
		["zero", airtime({ amountKobo: 0 })],
		["a fraction of a kobo", airtime({ amountKobo: 100.5 })],
		["a short number", airtime({ phone: "0803555" })],
		["an unknown network", airtime({ network: "nope" as never })],
		["electricity below its minimum", power({ amountKobo: 50_000 })],
		["a short meter", power({ number: "4512" })],
	])("refuses %s", async (_n, req) => {
		await expect(fresh().api.bills.quote(req)).rejects.toMatchObject({
			kind: "validation",
		});
	});

	it("refuses an unknown plan", async () => {
		await expect(
			fresh().api.bills.quote({
				kind: "data",
				network: "mtn",
				phone: "08035550142",
				planId: "x",
			}),
		).rejects.toMatchObject({ kind: "validation" });
	});
});

describe("bills customer lookup", () => {
	it("finds a customer", async () => {
		const c = await fresh().api.bills.lookupCustomer({
			provider: "ikeja",
			meterType: "prepaid",
			number: "45120098773",
		});
		expect(c).toEqual({ name: "Satar Sarafa", area: "Ikeja, Lagos" });
	});

	it("does not know every number", async () => {
		await expect(
			fresh().api.bills.lookupCustomer({
				provider: "ikeja",
				meterType: "prepaid",
				number: "00001234567",
			}),
		).rejects.toMatchObject({ kind: "rejected" });
	});

	it("wants the right length for the kind of meter", async () => {
		await expect(
			fresh().api.bills.lookupCustomer({
				provider: "ikeja",
				meterType: "postpaid",
				number: "45120098773",
			}),
		).rejects.toMatchObject({ kind: "validation" });
	});
});

describe("bills pay", () => {
	it("charges the total, once, and adds an Activity item", async () => {
		const c = fresh();
		const before = await balance(c);
		const r = await c.api.bills.pay(airtime());
		expect(r.status).toBe("successful");
		expect(await balance(c)).toBe(before - 100_000);
		const [first] = await c.api.account.getActivity();
		expect(first).toMatchObject({
			id: r.transactionId,
			kind: "airtime",
			name: "MTN airtime",
			amountKobo: -100_000,
			status: "successful",
			balanceAfterKobo: before - 100_000,
		});
		const detail = await c.api.account.getTransaction(r.transactionId);
		expect(detail.ids.find((i) => i.label === "Reference")?.value).toBe(
			r.reference,
		);
	});

	it("returns the same result for a repeat key and charges once", async () => {
		const c = fresh();
		const before = await balance(c);
		const a = await c.api.bills.pay(airtime());
		const b = await c.api.bills.pay(airtime());
		expect(b).toEqual(a);
		expect(await balance(c)).toBe(before - 100_000);
		expect(await c.api.account.getActivity()).toHaveLength(10);
	});

	it("still checks the PIN on a repeat key", async () => {
		const c = fresh();
		const a = await c.api.bills.pay(airtime());
		await expect(
			c.api.bills.pay(airtime({ pin: "0000" })),
		).rejects.toMatchObject({
			kind: "validation",
			triesLeft: 2,
		});
		await expect(c.api.bills.pay(airtime())).resolves.toEqual(a);
	});

	it("refuses a key that comes back with a different request", async () => {
		const c = fresh();
		const before = await balance(c);
		await c.api.bills.pay(airtime());
		await expect(
			c.api.bills.pay(airtime({ amountKobo: 200_000 })),
		).rejects.toMatchObject({ kind: "rejected" });
		expect(await balance(c)).toBe(before - 100_000);
	});

	it("gives prepaid electricity a 20 digit token and units", async () => {
		const c = fresh();
		const r = await c.api.bills.pay(power());
		expect(r.token).toMatch(/^\d{20}$/);
		expect(r.units).toBe("44.4 kWh");
		const detail = await c.api.account.getTransaction(r.transactionId);
		const token = detail.ids.find((i) => i.label === "Meter token");
		expect(token?.copyValue).toBe(r.token);
		expect(token?.value).toContain(" ");
	});

	it("gives postpaid electricity no token", async () => {
		const r = await fresh().api.bills.pay(
			power({ meterType: "postpaid", number: "4512009877" } as never),
		);
		expect(r.token).toBeUndefined();
		expect(r.units).toBeUndefined();
	});

	it("records data with its plan", async () => {
		const c = fresh();
		const cat = await c.api.bills.catalog();
		const plan = cat.networks[0]?.plans[7];
		const r = await c.api.bills.pay({
			kind: "data",
			network: "mtn",
			phone: "08035550142",
			planId: plan?.id ?? "",
			idempotencyKey: "d1",
			pin: PIN,
		});
		const detail = await c.api.account.getTransaction(r.transactionId);
		expect(detail.name).toBe("MTN data");
		expect(detail.note).toBe("7GB for 30 days");
		expect(detail.amountKobo).toBe(-(plan?.priceKobo ?? 0));
	});

	it("refuses more than the balance and charges nothing", async () => {
		const c = fresh();
		await c.api.limits.set({ dailyKobo: 500_000_000, pin: PIN });
		const before = await balance(c);
		await expect(
			c.api.bills.pay(airtime({ amountKobo: before + 100 })),
		).rejects.toMatchObject({
			kind: "rejected",
			userMessage: "That’s more than your balance.",
		});
		expect(await balance(c)).toBe(before);
		expect(await c.api.account.getActivity()).toHaveLength(9);
	});

	it("counts wrong PINs, then locks, and the lock holds for the right PIN", async () => {
		const c = fresh();
		const before = await balance(c);
		const wrong = (n: number) =>
			c.api.bills.pay(airtime({ pin: "1111", idempotencyKey: `w${n}` }));
		await expect(wrong(1)).rejects.toMatchObject({
			kind: "validation",
			triesLeft: 2,
		});
		await expect(wrong(2)).rejects.toMatchObject({
			kind: "validation",
			triesLeft: 1,
		});
		await expect(wrong(3)).rejects.toMatchObject({
			kind: "locked",
			retryAfterSeconds: 900,
		});
		await expect(
			c.api.bills.pay(airtime({ idempotencyKey: "r" })),
		).rejects.toMatchObject({
			kind: "locked",
		});
		expect(await balance(c)).toBe(before);
	});

	it("starts the count again after a right PIN", async () => {
		const c = fresh();
		await expect(
			c.api.bills.pay(airtime({ pin: "1111", idempotencyKey: "a" })),
		).rejects.toMatchObject({ triesLeft: 2 });
		await c.api.bills.pay(airtime({ idempotencyKey: "b" }));
		await expect(
			c.api.bills.pay(airtime({ pin: "1111", idempotencyKey: "c" })),
		).rejects.toMatchObject({ triesLeft: 2 });
	});

	it("never puts the PIN in an error", async () => {
		const c = fresh();
		try {
			await c.api.bills.pay(airtime({ pin: "7391", idempotencyKey: "z" }));
		} catch (e) {
			expect(JSON.stringify(e)).not.toContain("7391");
			expect(String((e as ApiError).message)).not.toContain("7391");
			expect((e as ApiError).userMessage).not.toContain("7391");
		}
	});

	it("never puts the PIN in a result", async () => {
		const r = await fresh().api.bills.pay(airtime({ pin: PIN }));
		expect(JSON.stringify(r)).not.toContain(PIN);
	});

	it("can reply pending", async () => {
		const c = fresh();
		c.controls.pendingNext = true;
		const r = await c.api.bills.pay(airtime());
		expect(r.status).toBe("pending");
		const detail = await c.api.account.getTransaction(r.transactionId);
		expect(detail.status).toBe("pending");
	});

	it("charges once when the reply is lost, and a retry sees the same result", async () => {
		const c = fresh();
		const before = await balance(c);
		c.controls.timeoutNext = true;
		await expect(c.api.bills.pay(airtime())).rejects.toMatchObject({
			kind: "timeout",
		});
		expect(await balance(c)).toBe(before - 100_000);
		const again = await c.api.bills.pay(airtime());
		expect(again.status).toBe("successful");
		expect(await balance(c)).toBe(before - 100_000);
	});

	it("reports unauthorized through the guard", async () => {
		const c = fresh();
		c.controls.unauthorized = true;
		const api = createApi({ mode: "mock", isDev: true, adapter: c.api });
		await expect(api.bills.catalog()).rejects.toMatchObject({
			kind: "unauthorized",
		});
		resetUnauthorized();
	});
});
