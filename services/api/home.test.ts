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
