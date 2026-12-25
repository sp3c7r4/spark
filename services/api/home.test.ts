import { ApiError } from "./errors";
import { createApi } from "./index";
import { createMockApi } from "./mock";
import { onUnauthorized, resetUnauthorized } from "./unauthorized";

const fresh = () => createMockApi({ delayMs: 0 });

describe("mock activity", () => {
	it("returns the newest first, in whole kobo", async () => {
		const items = await fresh().api.account.getActivity();
		const times = items.map((i) => Date.parse(i.createdAt));
		expect(times).toEqual([...times].sort((a, b) => b - a));
		for (const item of items) {
			expect(Number.isSafeInteger(item.amountKobo)).toBe(true);
			expect(Number.isSafeInteger(item.balanceAfterKobo)).toBe(true);
		}
	});

	it("honours the limit", async () => {
		const { api } = fresh();
		expect(await api.account.getActivity({ limit: 5 })).toHaveLength(5);
		expect(await api.account.getActivity({ limit: 0 })).toHaveLength(0);
	});

	it("shows money in as positive and out as negative", async () => {
		const items = await fresh().api.account.getActivity();
		for (const item of items) {
			expect(
				item.kind === "received" ? item.amountKobo > 0 : item.amountKobo < 0,
			).toBe(true);
		}
	});

	it("starts from today's balance", async () => {
		const { api } = fresh();
		const [first] = await api.account.getActivity();
		expect(first?.balanceAfterKobo).toBe(
			(await api.account.getBalance()).availableKobo,
		);
	});

	it("never puts a row in the future", async () => {
		const items = await fresh().api.account.getActivity();
		for (const item of items)
			expect(Date.parse(item.createdAt)).toBeLessThan(Date.now());
	});

	it("fails the way the test switch says", async () => {
		const client = fresh();
		client.controls.failNext = new ApiError("timeout");
		await expect(client.api.account.getActivity()).rejects.toMatchObject({
			kind: "timeout",
		});
	});
});

describe("mock transactions", () => {
	it("has the nine items from the boards, newest first", async () => {
		const items = await fresh().api.account.getActivity();
		expect(items).toHaveLength(9);
		expect(items.map((i) => i.id)).toEqual([
			"tx-1",
			"tx-2",
			"tx-3",
			"tx-4",
			"tx-5",
			"tx-6",
			"tx-7",
			"tx-8",
			"tx-9",
		]);
	});

	it("keeps the detail rows out of the list", async () => {
		const [first] = await fresh().api.account.getActivity();
		expect(first).not.toHaveProperty("people");
		expect(first).not.toHaveProperty("ids");
	});

	it("returns the pending transfer with its fees adding up", async () => {
		const tx = await fresh().api.account.getTransaction("tx-2");
		expect(tx.status).toBe("pending");
		expect(tx.bankName).toBe("GTBank");
		const kobo = (label: string) =>
			tx.money.find((r) => r.label === label)?.kobo;
		for (const row of tx.money) {
			if (row.kobo !== undefined)
				expect(Number.isSafeInteger(row.kobo)).toBe(true);
		}
		expect(
			(kobo("Amount") ?? 0) +
				(kobo("Transfer fee") ?? 0) +
				(kobo("Stamp duty") ?? 0),
		).toBe(kobo("Total"));
		expect(-tx.amountKobo).toBe(kobo("Total"));
	});

	it("gives the meter token a copy value without spaces", async () => {
		const tx = await fresh().api.account.getTransaction("tx-4");
		const token = tx.ids.find((r) => r.label === "Meter token");
		expect(token?.value).toContain(" ");
		expect(token?.copyValue).toBe(token?.value.replace(/ /g, ""));
	});

	it("refuses an id it does not know", async () => {
		await expect(
			fresh().api.account.getTransaction("nope"),
		).rejects.toMatchObject({ kind: "rejected" });
	});

	it("does not let a caller change the stored data", async () => {
		const { api } = fresh();
		const tx = await api.account.getTransaction("tx-1");
		tx.people[0] = { label: "From", value: "Someone else" };
		expect((await api.account.getTransaction("tx-1")).people[0]?.value).toBe(
			"Chidi Okafor",
		);
	});

	it("reports unauthorized through the guard", async () => {
		const client = fresh();
		client.controls.unauthorized = true;
		const api = createApi({ mode: "mock", isDev: true, adapter: client.api });
		await expect(api.account.getTransaction("tx-1")).rejects.toMatchObject({
			kind: "unauthorized",
		});
		resetUnauthorized();
	});
});

describe("mock notifications", () => {
	it("lists newest first with three unread", async () => {
		const list = await fresh().api.notifications.list();
		expect(list).toHaveLength(7);
		expect(list.filter((n) => !n.read)).toHaveLength(3);
		const times = list.map((n) => Date.parse(n.createdAt));
		expect(times).toEqual([...times].sort((a, b) => b - a));
	});

	it("marks one read, and doing it twice is fine", async () => {
		const { api } = fresh();
		await api.notifications.markRead("n-1");
		await api.notifications.markRead("n-1");
		const list = await api.notifications.list();
		expect(list.find((n) => n.id === "n-1")?.read).toBe(true);
		expect(list.filter((n) => !n.read)).toHaveLength(2);
	});

	it("ignores an id it does not know", async () => {
		await expect(
			fresh().api.notifications.markRead("nope"),
		).resolves.toBeUndefined();
	});

	it("marks all read", async () => {
		const { api } = fresh();
		await api.notifications.markAllRead();
		expect((await api.notifications.list()).every((n) => n.read)).toBe(true);
	});

	it("only offers targets the app knows", async () => {
		const list = await fresh().api.notifications.list();
		for (const n of list) {
			expect(["transaction", "receive", "settings"]).toContain(n.target.to);
		}
	});
});

describe("session guard on the new calls", () => {
	it("reports unauthorized once through the one handler", async () => {
		resetUnauthorized();
		const spy = jest.fn();
		onUnauthorized(spy);
		const client = fresh();
		client.controls.unauthorized = true;
		const api = createApi({ mode: "mock", isDev: true, adapter: client.api });
		await expect(api.account.getActivity()).rejects.toMatchObject({
			kind: "unauthorized",
		});
		await expect(api.notifications.list()).rejects.toMatchObject({
			kind: "unauthorized",
		});
		expect(spy).toHaveBeenCalledTimes(1);
		resetUnauthorized();
	});
});
