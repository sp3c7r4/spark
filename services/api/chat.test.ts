import { createMockApi } from "./mock";

const api = () => createMockApi({ delayMs: 0 }).api;

describe("chat.interpret", () => {
	it("drafts a transfer from a name and an amount, with the note", async () => {
		const r = await api().chat.interpret({
			text: "Send 20k to Bukola for the generator repair",
		});
		expect(r).toMatchObject({
			kind: "draft",
			draft: {
				kind: "transfer",
				to: { name: "Bukola Salami", bank: "GTBank", number: "0142778903" },
				amountKobo: 2_000_000,
				note: "the generator repair",
			},
		});
	});

	it.each([
		["Send 1.5k to Tunde", 150_000],
		["pay Adaeze 2,500", 250_000],
		["give kelechi 1m", 100_000_000],
		["send ₦750 to bukola", 75_000],
	])("reads the amount in %s", async (text, kobo) => {
		const r = await api().chat.interpret({ text });
		expect(
			r.kind === "draft" && r.draft.kind === "transfer" && r.draft.amountKobo,
		).toBe(kobo);
	});

	it("drafts airtime for the user's own number on their network", async () => {
		const r = await api().chat.interpret({ text: "Buy me 1k MTN airtime" });
		expect(r).toMatchObject({
			kind: "draft",
			draft: {
				kind: "bill",
				title: "MTN airtime",
				where: "0803 555 0142",
				request: {
					kind: "airtime",
					network: "mtn",
					phone: "08035550142",
					amountKobo: 100_000,
				},
			},
		});
	});

	it("drafts electricity on the saved meter", async () => {
		const r = await api().chat.interpret({
			text: "Pay 10k for light, Ikeja Electric",
		});
		expect(
			r.kind === "draft" && r.draft.kind === "bill" && r.draft.request,
		).toMatchObject({
			kind: "electricity",
			provider: "ikeja",
			meterType: "prepaid",
			amountKobo: 1_000_000,
		});
	});

	it("never puts a price or a fee in a draft", async () => {
		const r = await api().chat.interpret({ text: "Send 20k to Bukola" });
		expect(JSON.stringify(r)).not.toMatch(/fee|total|stamp/i);
	});

	it.each([
		["Pay Bukola", "How much should I send to Bukola?"],
		[
			"Send 5k to Chidi",
			"I couldn’t find that person in your recents. Who should I pay?",
		],
		["Buy airtime", "How much airtime should I buy?"],
		["Pay for light 5k", "Which electricity company should I pay?"],
		["Pay Ikeja light", "How much should I pay?"],
		["hello", "Who should I pay, and how much?"],
	])("asks when it needs more: %s", async (text, message) => {
		expect(await api().chat.interpret({ text })).toMatchObject({
			kind: "ask",
			message,
		});
	});

	it.each([
		"send 5k to 0123456789",
		"send 5k to 012 345 6789",
		"send 5k to 012-345-6789",
		"airtime for 08035550142",
		"",
		"   ",
		"x".repeat(201),
	])("refuses %j", async (text) => {
		await expect(api().chat.interpret({ text })).rejects.toMatchObject({
			kind: "validation",
		});
	});

	it("takes an amount of 7 digits", async () => {
		const r = await api().chat.interpret({ text: "send 5000000 to Tunde" });
		expect(r.kind).toBe("draft");
	});

	it("does not move money", async () => {
		const c = createMockApi({ delayMs: 0 });
		const before = (await c.api.account.getBalance()).availableKobo;
		await c.api.chat.interpret({ text: "Send 20k to Bukola" });
		expect((await c.api.account.getBalance()).availableKobo).toBe(before);
		expect((await c.api.limits.get()).usedTodayKobo).toBe(1_606_000);
	});
});

const audio = (durationMs: number) => ({
	audio: { uri: "file:///a.m4a", durationMs },
});

describe("chat.sendVoice", () => {
	it("hears the note and drafts a payment, stored as a voice turn", async () => {
		const a = api();
		const r = await a.chat.sendVoice(audio(4000));
		expect(r.kind).toBe("draft");
		const c = await a.chat.history.get({ id: r.conversationId });
		expect(c.turns[0]).toMatchObject({ source: "voice", said: "Voice note" });
	});

	it("never turns the audio into text for the app", async () => {
		const r = await api().chat.sendVoice(audio(4000));
		expect(JSON.stringify(r)).not.toContain("Send 20k");
	});

	it.each([0, -5, 60_001])("refuses a recording of %d ms", async (ms) => {
		await expect(api().chat.sendVoice(audio(ms))).rejects.toMatchObject({
			kind: "validation",
		});
	});

	it("accepts exactly 60 seconds", async () => {
		await expect(api().chat.sendVoice(audio(60_000))).resolves.toBeTruthy();
	});

	it("asks again when the note is unreadable", async () => {
		const c = createMockApi({ delayMs: 0 });
		c.controls.unreadableNext = true;
		expect((await c.api.chat.sendVoice(audio(3000))).kind).toBe("ask");
	});
});

const image = { uri: "file:///b.jpg", width: 800, height: 1200 };

describe("chat.readBill", () => {
	it("drafts an electricity bill, never a transfer", async () => {
		const r = await api().chat.readBill({ image });
		expect(r).toMatchObject({
			kind: "draft",
			draft: { kind: "bill", request: { kind: "electricity" } },
		});
	});

	it("asks when the photo cannot be read", async () => {
		const c = createMockApi({ delayMs: 0 });
		c.controls.unreadableNext = true;
		expect((await c.api.chat.readBill({ image })).kind).toBe("ask");
		expect((await c.api.chat.readBill({ image })).kind).toBe("draft");
	});

	it("refuses an empty image", async () => {
		await expect(
			api().chat.readBill({ image: { uri: "", width: 1, height: 1 } }),
		).rejects.toMatchObject({ kind: "validation" });
		await expect(
			api().chat.readBill({ image: { uri: "x", width: 0, height: 1 } }),
		).rejects.toMatchObject({ kind: "validation" });
	});
});

describe("chat.history", () => {
	const pay = (turnId: string) => ({
		bank: "GTBank",
		number: "0142778903",
		amountKobo: 2_000_000,
		idempotencyKey: `k-${turnId}`,
		pin: "4829",
		chatTurn: turnId,
	});

	it("starts empty", async () => {
		expect(await api().chat.history.list()).toEqual({ items: [] });
	});

	it("groups turns by conversation, newest first", async () => {
		const { api: a } = createMockApi({ delayMs: 0 });
		const one = await a.chat.interpret({ text: "Pay Bukola" });
		await a.chat.interpret({ text: "20k", conversationId: one.conversationId });
		const two = await a.chat.interpret({ text: "Buy me 1k MTN airtime" });
		expect(two.conversationId).not.toBe(one.conversationId);
		const { items } = await a.chat.history.list();
		expect(items.map((i) => i.title)).toEqual([
			"Buy me 1k MTN airtime",
			"Pay Bukola",
		]);
		const conv = await a.chat.history.get({ id: one.conversationId });
		expect(conv.turns.map((t) => t.said)).toEqual(["Pay Bukola", "20k"]);
		expect(conv.turns[0]).toMatchObject({
			outcome: "asked",
			question: "How much should I send to Bukola?",
		});
	});

	it("does not store a refused sentence", async () => {
		const { api: a } = createMockApi({ delayMs: 0 });
		await expect(
			a.chat.interpret({ text: "send 5k to 0123456789" }),
		).rejects.toBeTruthy();
		expect(await a.chat.history.list()).toEqual({ items: [] });
	});

	it("a draft nobody paid is abandoned, declined when declined", async () => {
		const { api: a } = createMockApi({ delayMs: 0 });
		const r = await a.chat.interpret({ text: "Send 20k to Bukola" });
		const get = async () =>
			(await a.chat.history.get({ id: r.conversationId })).turns[0];
		expect(await get()).toMatchObject({
			outcome: "abandoned",
			amountKobo: 2_000_000,
			name: "Bukola Salami",
		});
		await a.chat.decline({ turnId: r.turnId });
		expect((await get())?.outcome).toBe("declined");
	});

	it("takes the outcome from the pay result, not from the app", async () => {
		const c = createMockApi({ delayMs: 0 });
		const r = await c.api.chat.interpret({ text: "Send 20k to Bukola" });
		const sent = await c.api.transfers.send(pay(r.turnId));
		const turn = (await c.api.chat.history.get({ id: r.conversationId }))
			.turns[0];
		expect(turn).toMatchObject({
			outcome: "sent",
			transactionId: sent.transactionId,
		});
		// Declining after payment changes nothing.
		await c.api.chat.decline({ turnId: r.turnId });
		expect(
			(await c.api.chat.history.get({ id: r.conversationId })).turns[0]
				?.outcome,
		).toBe("sent");
	});

	it("a timeout is pending, a wrong PIN leaves it abandoned", async () => {
		const c = createMockApi({ delayMs: 0 });
		const r = await c.api.chat.interpret({ text: "Send 20k to Bukola" });
		const outcome = async () =>
			(await c.api.chat.history.get({ id: r.conversationId })).turns[0]
				?.outcome;
		await expect(
			c.api.transfers.send({ ...pay(r.turnId), pin: "1111" }),
		).rejects.toBeTruthy();
		expect(await outcome()).toBe("abandoned");
		c.controls.timeoutNext = true;
		await expect(c.api.transfers.send(pay(r.turnId))).rejects.toMatchObject({
			kind: "timeout",
		});
		expect(await outcome()).toBe("pending");
	});

	it("a bill payment that stays pending shows as pending", async () => {
		const c = createMockApi({ delayMs: 0 });
		const r = await c.api.chat.interpret({ text: "Buy me 1k MTN airtime" });
		if (r.kind !== "draft" || r.draft.kind !== "bill") throw new Error("draft");
		c.controls.pendingNext = true;
		await c.api.bills.pay({
			...r.draft.request,
			idempotencyKey: "k1",
			pin: "4829",
			chatTurn: r.turnId,
		});
		expect(
			(await c.api.chat.history.get({ id: r.conversationId })).turns[0]
				?.outcome,
		).toBe("pending");
	});

	it("pages 20 at a time", async () => {
		const { api: a } = createMockApi({ delayMs: 0 });
		for (let i = 0; i < 25; i++) await a.chat.interpret({ text: `hello ${i}` });
		const first = await a.chat.history.list();
		expect(first.items).toHaveLength(20);
		expect(first.items[0]?.title).toBe("hello 24");
		expect(first.next).toBeTruthy();
		const second = await a.chat.history.list({ cursor: first.next });
		expect(second.items).toHaveLength(5);
		expect(second.next).toBeUndefined();
	});

	it("removes one, clears all, and refuses an unknown id", async () => {
		const { api: a } = createMockApi({ delayMs: 0 });
		const one = await a.chat.interpret({ text: "hello one" });
		await a.chat.interpret({ text: "hello two" });
		await a.chat.history.remove({ id: one.conversationId });
		expect((await a.chat.history.list()).items.map((i) => i.title)).toEqual([
			"hello two",
		]);
		await expect(
			a.chat.history.get({ id: one.conversationId }),
		).rejects.toMatchObject({ kind: "rejected" });
		await a.chat.history.clear();
		expect(await a.chat.history.list()).toEqual({ items: [] });
	});

	it("keeps the source of a voice message and a photo", async () => {
		const { api: a } = createMockApi({ delayMs: 0 });
		const v = await a.chat.sendVoice(audio(3000));
		const p = await a.chat.readBill({ image });
		expect(
			(await a.chat.history.get({ id: v.conversationId })).turns[0]?.source,
		).toBe("voice");
		expect(
			(await a.chat.history.get({ id: p.conversationId })).turns[0],
		).toMatchObject({ source: "photo", said: "Photo of a bill" });
	});

	it("never keeps a PIN or account number", async () => {
		const c = createMockApi({ delayMs: 0 });
		const r = await c.api.chat.interpret({ text: "Send 20k to Bukola" });
		await c.api.transfers.send(pay(r.turnId));
		const text = JSON.stringify(
			await c.api.chat.history.get({ id: r.conversationId }),
		);
		expect(text).not.toContain("4829");
		expect(text).not.toContain("0142778903");
	});
});
