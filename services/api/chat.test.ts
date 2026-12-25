import { createMockApi } from "./mock";

const api = () => createMockApi({ delayMs: 0 }).api;

describe("chat.interpret", () => {
	it("drafts a transfer from a name and an amount, with the note", async () => {
		const r = await api().chat.interpret({
			text: "Send 20k to Bukola for the generator repair",
		});
		expect(r).toEqual({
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
		expect(r).toEqual({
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
		expect(await api().chat.interpret({ text })).toEqual({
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

describe("chat.transcribe", () => {
	it("returns a sentence the interpreter understands", async () => {
		const a = api();
		const { text } = await a.chat.transcribe();
		expect((await a.chat.interpret({ text })).kind).toBe("draft");
	});
});
