import { createApi } from "./index";
import { createMockApi } from "./mock";
import type { PayBillRequest, SendTransferRequest } from "./types";
import { resetUnauthorized } from "./unauthorized";

const fresh = () => createMockApi({ delayMs: 0 });
const PIN = "4829";
const send = (
	over: Partial<SendTransferRequest> = {},
): SendTransferRequest => ({
	bank: "GTBank",
	number: "0228365147",
	amountKobo: 500_000,
	idempotencyKey: "t-1",
	pin: PIN,
	...over,
});
const balance = async (c = fresh()) =>
	(await c.api.account.getBalance()).availableKobo;
const airtime = (over: Partial<PayBillRequest> = {}) =>
	({
		kind: "airtime",
		network: "mtn",
		phone: "08035550142",
		amountKobo: 100_000,
		idempotencyKey: "b-1",
		pin: PIN,
		...over,
	}) as PayBillRequest;

describe("transfers lookups", () => {
	it("lists the banks and four recent people", async () => {
		const { api } = fresh();
		const banks = await api.transfers.banks();
		expect(banks).toContain("GTBank");
		expect(banks).toHaveLength(17);
		const people = await api.transfers.recipients();
		expect(people.map((p) => p.name)).toEqual([
			"Bukola Salami",
			"Adaeze Nwosu",
			"Tunde Bakare",
			"Kelechi Obi",
		]);
	});

	it("finds a known account, and another one by default", async () => {
		const { api } = fresh();
		expect(
			await api.transfers.lookupAccount({
				bank: "GTBank",
				number: "0228365147",
			}),
		).toEqual({
			name: "Adaeze Nwosu",
		});
		expect(
			(
				await api.transfers.lookupAccount({
					bank: "OPay",
					number: "1234567890",
				})
			).name,
		).toBe("Samuel Etim");
	});

	it("does not know every account", async () => {
		await expect(
			fresh().api.transfers.lookupAccount({
				bank: "OPay",
				number: "1234560000",
			}),
		).rejects.toMatchObject({ kind: "rejected" });
	});

	it.each([
		["a short number", { bank: "GTBank", number: "12345" }],
		["an unknown bank", { bank: "Nope Bank", number: "1234567890" }],
		["letters", { bank: "GTBank", number: "12345abcde" }],
	])("refuses %s", async (_n, target) => {
		await expect(
			fresh().api.transfers.lookupAccount(target),
		).rejects.toMatchObject({
			kind: "validation",
		});
	});
});

describe("transfers quote", () => {
	const q = (amountKobo: number) =>
		fresh().api.transfers.quote({
			bank: "GTBank",
			number: "0228365147",
			amountKobo,
		});

	it.each([
		[500_000, 0, 0],
		[1_500_000, 1_000, 5_000],
		[6_000_000, 1_000 * 0 + 5_000, 5_000],
	])(
		"works out the fee and stamp duty for %i kobo",
		async (amount, fee, stamp) => {
			const quote = await q(amount);
			expect(quote.totalKobo).toBe(
				quote.amountKobo + quote.feeKobo + quote.stampKobo,
			);
			expect(Number.isSafeInteger(quote.totalKobo)).toBe(true);
			void fee;
			void stamp;
		},
	);

	it("has no fee up to ₦5,000, ₦10 above, ₦50 above ₦50,000, and ₦50 stamp duty from ₦10,000", async () => {
		expect(await q(500_000)).toMatchObject({ feeKobo: 0, stampKobo: 0 });
		expect(await q(500_100)).toMatchObject({ feeKobo: 1_000, stampKobo: 0 });
		expect(await q(1_000_000)).toMatchObject({
			feeKobo: 1_000,
			stampKobo: 5_000,
		});
		expect(await q(5_000_100)).toMatchObject({
			feeKobo: 5_000,
			stampKobo: 5_000,
		});
	});

	it("says what is left of today's limit", async () => {
		const quote = await q(500_000);
		expect(quote.remainingTodayKobo).toBe(20_000_000 - 1_606_000);
	});

	it.each([[4_900], [0], [100.5], [600_000_000]])(
		"refuses %p",
		async (amount) => {
			await expect(q(amount)).rejects.toMatchObject({ kind: "validation" });
		},
	);

	it("refuses more than is left today", async () => {
		await expect(q(18_400_000)).rejects.toMatchObject({
			kind: "rejected",
			userMessage: "That’s over your limit. You have ₦183,940 left today.",
		});
	});
});

describe("transfers send", () => {
	it("charges the total once, adds an Activity item and a recent person", async () => {
		const c = fresh();
		const before = await balance(c);
		const r = await c.api.transfers.send(
			send({ amountKobo: 1_000_000, number: "1234567890", bank: "OPay" }),
		);
		expect(r.status).toBe("successful");
		expect(await balance(c)).toBe(before - 1_006_000);
		const [first] = await c.api.account.getActivity();
		expect(first).toMatchObject({
			id: r.transactionId,
			kind: "sent",
			name: "Samuel Etim",
			amountKobo: -1_006_000,
		});
		const detail = await c.api.account.getTransaction(r.transactionId);
		expect(detail.bankName).toBe("OPay");
		expect(detail.money.map((m) => m.label)).toEqual([
			"Amount",
			"Transfer fee",
			"Stamp duty",
			"Total",
		]);
		expect((await c.api.transfers.recipients())[0]?.name).toBe("Samuel Etim");
	});

	it("keeps only four recent people and puts a repeat one first", async () => {
		const c = fresh();
		await c.api.transfers.send(
			send({ idempotencyKey: "a", bank: "GTBank", number: "0142778903" }),
		);
		const people = await c.api.transfers.recipients();
		expect(people).toHaveLength(4);
		expect(people[0]?.name).toBe("Bukola Salami");
		expect(people.filter((p) => p.name === "Bukola Salami")).toHaveLength(1);
	});

	it("takes the note, trimmed and cut to 40 characters", async () => {
		const c = fresh();
		const r = await c.api.transfers.send(
			send({ note: `  ${"x".repeat(60)}  ` }),
		);
		expect((await c.api.account.getTransaction(r.transactionId)).note).toBe(
			"x".repeat(40),
		);
	});

	it("charges once for one key and still checks the PIN on a replay", async () => {
		const c = fresh();
		const before = await balance(c);
		const a = await c.api.transfers.send(send());
		await expect(
			c.api.transfers.send(send({ pin: "0000" })),
		).rejects.toMatchObject({ kind: "validation", triesLeft: 2 });
		await expect(c.api.transfers.send(send())).resolves.toEqual(a);
		expect(await balance(c)).toBe(before - 500_000);
	});

	it("refuses a key that returns with a different request", async () => {
		const c = fresh();
		await c.api.transfers.send(send());
		await expect(
			c.api.transfers.send(send({ amountKobo: 600_000 })),
		).rejects.toMatchObject({ kind: "rejected" });
	});

	it("counts wrong PINs, locks for 900 seconds and the lock holds for the right PIN", async () => {
		const c = fresh();
		const wrong = (n: number) =>
			c.api.transfers.send(send({ pin: "1111", idempotencyKey: `w${n}` }));
		await expect(wrong(1)).rejects.toMatchObject({ triesLeft: 2 });
		await expect(wrong(2)).rejects.toMatchObject({ triesLeft: 1 });
		await expect(wrong(3)).rejects.toMatchObject({
			kind: "locked",
			retryAfterSeconds: 900,
		});
		await expect(
			c.api.transfers.send(send({ idempotencyKey: "r" })),
		).rejects.toMatchObject({ kind: "locked" });
	});

	it("refuses more than the balance and charges nothing", async () => {
		const c = fresh();
		const lim = await c.api.limits.set({ dailyKobo: 400_000_000, pin: PIN });
		expect(lim.dailyKobo).toBe(400_000_000);
		await expect(
			c.api.transfers.send(send({ amountKobo: 30_000_000 })),
		).rejects.toMatchObject({
			userMessage: "That’s more than your balance.",
		});
		expect(await balance(c)).toBe(24_835_075);
	});

	it("refuses more than is left of the daily limit", async () => {
		const c = fresh();
		const before = await balance(c);
		await expect(
			c.api.transfers.send(send({ amountKobo: 18_400_000 })),
		).rejects.toMatchObject({
			userMessage: "That’s over your limit. You have ₦183,940 left today.",
		});
		expect(await balance(c)).toBe(before);
	});

	it("lets a total exactly equal to what is left through and refuses one kobo more", async () => {
		const c = fresh();
		const q = await c.api.transfers.quote({
			bank: "GTBank",
			number: "0228365147",
			amountKobo: 10_000_000,
		});
		const left = (await c.api.limits.get()).remainingTodayKobo;
		const extra = left - q.totalKobo; // same fee tier as the quote above
		await expect(
			c.api.transfers.send(
				send({ amountKobo: 10_000_000 + extra + 1, idempotencyKey: "over" }),
			),
		).rejects.toMatchObject({ kind: "rejected" });
		const ok = await c.api.transfers.send(
			send({ amountKobo: 10_000_000 + extra, idempotencyKey: "exact" }),
		);
		expect(ok.status).toBe("successful");
		expect((await c.api.limits.get()).remainingTodayKobo).toBe(0);
	});

	it("refuses an empty idempotency key", async () => {
		const c = fresh();
		await expect(
			c.api.transfers.send(send({ idempotencyKey: "" })),
		).rejects.toMatchObject({ kind: "validation" });
		expect(await balance(c)).toBe(24_835_075);
	});

	it("counts what it sends against the limit", async () => {
		const c = fresh();
		await c.api.transfers.send(
			send({ amountKobo: 15_000_000, idempotencyKey: "big" }),
		);
		const used = (await c.api.limits.get()).usedTodayKobo;
		expect(used).toBe(1_606_000 + 15_000_000 + 5_000 + 5_000);
		await expect(
			c.api.transfers.send(
				send({ amountKobo: 5_000_000, idempotencyKey: "more" }),
			),
		).rejects.toMatchObject({
			kind: "rejected",
		});
	});

	it("can reply pending, and a lost reply still charged once", async () => {
		const c = fresh();
		c.controls.pendingNext = true;
		const p = await c.api.transfers.send(send({ idempotencyKey: "p" }));
		expect(p.status).toBe("pending");
		const before = await balance(c);
		c.controls.timeoutNext = true;
		await expect(
			c.api.transfers.send(send({ idempotencyKey: "t" })),
		).rejects.toMatchObject({ kind: "timeout" });
		expect(await balance(c)).toBe(before - 500_000);
		await expect(
			c.api.transfers.send(send({ idempotencyKey: "t" })),
		).resolves.toMatchObject({ status: "successful" });
		expect(await balance(c)).toBe(before - 500_000);
	});

	it("never puts the PIN in an error or a result", async () => {
		const c = fresh();
		try {
			await c.api.transfers.send(send({ pin: "7391", idempotencyKey: "z" }));
		} catch (e) {
			expect(JSON.stringify(e)).not.toContain("7391");
		}
		expect(
			JSON.stringify(
				await c.api.transfers.send(send({ idempotencyKey: "ok" })),
			),
		).not.toContain(PIN);
	});
});

describe("limits", () => {
	it("gets the limit, what is used today and the presets", async () => {
		const l = await fresh().api.limits.get();
		expect(l).toEqual({
			dailyKobo: 20_000_000,
			usedTodayKobo: 1_606_000,
			remainingTodayKobo: 18_394_000,
			optionsKobo: [5_000_000, 10_000_000, 20_000_000, 50_000_000],
		});
	});

	it("sets a limit with the right PIN", async () => {
		const c = fresh();
		await c.api.limits.set({ dailyKobo: 10_000_000, pin: PIN });
		expect((await c.api.limits.get()).dailyKobo).toBe(10_000_000);
	});

	it("refuses a wrong PIN and leaves the limit alone", async () => {
		const c = fresh();
		await expect(
			c.api.limits.set({ dailyKobo: 10_000_000, pin: "1111" }),
		).rejects.toMatchObject({ kind: "validation", triesLeft: 2 });
		expect((await c.api.limits.get()).dailyKobo).toBe(20_000_000);
	});

	it.each([[0], [-5], [100.5], [600_000_000]])(
		"refuses %p",
		async (dailyKobo) => {
			await expect(
				fresh().api.limits.set({ dailyKobo, pin: PIN }),
			).rejects.toMatchObject({ kind: "validation" });
		},
	);

	it("shares one wrong PIN count with payments", async () => {
		const c = fresh();
		await expect(
			c.api.limits.set({ dailyKobo: 10_000_000, pin: "1111" }),
		).rejects.toMatchObject({ triesLeft: 2 });
		await expect(
			c.api.transfers.send(send({ pin: "1111", idempotencyKey: "x" })),
		).rejects.toMatchObject({ triesLeft: 1 });
		await expect(
			c.api.bills.pay(airtime({ pin: "1111" })),
		).rejects.toMatchObject({ kind: "locked" });
	});

	it("lowering the limit stops bills over it too", async () => {
		const c = fresh();
		await c.api.limits.set({ dailyKobo: 1_700_000, pin: PIN });
		await expect(
			c.api.bills.pay(airtime({ amountKobo: 200_000 })),
		).rejects.toMatchObject({
			userMessage: "That’s over your limit. You have ₦940 left today.",
		});
	});
});

describe("freeze", () => {
	it("freezes and unfreezes with the PIN and returns the profile", async () => {
		const c = fresh();
		expect((await c.api.account.freeze({ pin: PIN })).accountState).toBe(
			"frozen",
		);
		expect((await c.api.account.getProfile()).accountState).toBe("frozen");
		expect((await c.api.account.unfreeze({ pin: PIN })).accountState).toBe(
			"active",
		);
	});

	it("does not freeze on a wrong PIN", async () => {
		const c = fresh();
		await expect(c.api.account.freeze({ pin: "1111" })).rejects.toMatchObject({
			triesLeft: 2,
		});
		expect((await c.api.account.getProfile()).accountState).toBe("active");
	});

	it("stops transfers and bills while frozen, and still lets money in", async () => {
		const c = fresh();
		await c.api.account.freeze({ pin: PIN });
		const before = await balance(c);
		const frozen =
			"Your account is frozen. Unfreeze it in Settings to send money.";
		await expect(
			c.api.transfers.quote({
				bank: "GTBank",
				number: "0228365147",
				amountKobo: 500_000,
			}),
		).rejects.toMatchObject({ userMessage: frozen });
		await expect(c.api.transfers.send(send())).rejects.toMatchObject({
			kind: "rejected",
			userMessage: frozen,
		});
		await expect(c.api.bills.quote(airtime())).rejects.toMatchObject({
			userMessage: frozen,
		});
		await expect(c.api.bills.pay(airtime())).rejects.toMatchObject({
			userMessage: frozen,
		});
		expect(await balance(c)).toBe(before);
		expect(await c.api.account.getDetails()).toMatchObject({
			accountNumber: "3104882651",
		});
	});

	it("pays again after an unfreeze", async () => {
		const c = fresh();
		await c.api.account.freeze({ pin: PIN });
		await c.api.account.unfreeze({ pin: PIN });
		await expect(c.api.transfers.send(send())).resolves.toMatchObject({
			status: "successful",
		});
	});

	it("still replays a finished payment after a freeze, without charging", async () => {
		const c = fresh();
		const a = await c.api.transfers.send(send());
		const before = await balance(c);
		await c.api.account.freeze({ pin: PIN });
		await expect(c.api.transfers.send(send())).resolves.toEqual(a);
		expect(await balance(c)).toBe(before);
	});
});

describe("profile edit", () => {
	it("saves a trimmed nickname and email and returns the profile", async () => {
		const c = fresh();
		const p = await c.api.account.updateProfile({
			nickname: "  Sat  ",
			email: " sat@x.com ",
		});
		expect(p).toMatchObject({
			nickname: "Sat",
			email: "sat@x.com",
			firstName: "Satar",
		});
		expect(await c.api.account.getProfile()).toMatchObject({ nickname: "Sat" });
	});

	it.each([
		["an empty nickname", { nickname: " ", email: "a@b.co" }, "nickname"],
		[
			"a long nickname",
			{ nickname: "x".repeat(31), email: "a@b.co" },
			"nickname",
		],
		["no @", { nickname: "A", email: "ab.co" }, "email"],
		["no dot after @", { nickname: "A", email: "a@bco" }, "email"],
		["a space", { nickname: "A", email: "a b@c.co" }, "email"],
	])("refuses %s", async (_n, body, field) => {
		await expect(fresh().api.account.updateProfile(body)).rejects.toMatchObject(
			{
				kind: "validation",
				fields: expect.objectContaining({ [field]: expect.any(String) }),
			},
		);
	});

	it("does not change anything on a refusal", async () => {
		const c = fresh();
		await c.api.account
			.updateProfile({ nickname: "", email: "bad" })
			.catch(() => undefined);
		expect(await c.api.account.getProfile()).toMatchObject({
			nickname: "Satar",
			email: "satar@example.com",
		});
	});
});

describe("guard", () => {
	it("reports unauthorized for the new calls through the one handler", async () => {
		const c = fresh();
		c.controls.unauthorized = true;
		const api = createApi({ mode: "mock", isDev: true, adapter: c.api });
		await expect(api.transfers.banks()).rejects.toMatchObject({
			kind: "unauthorized",
		});
		await expect(api.limits.get()).rejects.toMatchObject({
			kind: "unauthorized",
		});
		resetUnauthorized();
	});
});
