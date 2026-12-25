import { ApiError } from "../services/api";
import { createMockApi } from "../services/api/mock";
import { unreadCount, useNotifications } from "./notifications";
import { useSession } from "./session";

let mockClient = createMockApi({ delayMs: 0 });
jest.mock("../services/api", () => ({
	...jest.requireActual("../services/api"),
	getApi: () => mockClient.api,
}));

beforeEach(() => {
	mockClient = createMockApi({ delayMs: 0 });
	useNotifications.getState().reset();
	useSession.setState(useSession.getInitialState());
});

const state = () => useNotifications.getState();

describe("notifications store", () => {
	it("loads the list and counts what is unread", async () => {
		await state().load();
		expect(state().status).toBe("ready");
		expect(state().items).toHaveLength(7);
		expect(unreadCount(state())).toBe(3);
	});

	it("marks one read and the count drops by one", async () => {
		await state().load();
		await state().markRead("n-1");
		expect(unreadCount(state())).toBe(2);
		expect((await mockClient.api.notifications.list())[0]?.read).toBe(true);
	});

	it("marks all read", async () => {
		await state().load();
		await state().markAllRead();
		expect(unreadCount(state())).toBe(0);
	});

	it("puts the unread state back when the server refuses", async () => {
		await state().load();
		mockClient.controls.failNext = new ApiError("network");
		await state().markRead("n-1");
		expect(unreadCount(state())).toBe(3);
	});

	it("keeps the error for the screen", async () => {
		mockClient.controls.failNext = new ApiError("network");
		await state().load();
		expect(state().status).toBe("error");
		expect(state().error?.kind).toBe("network");
	});

	it.each(["inactivity", "unauthorized", "user"] as const)(
		"is emptied when the session ends by %s",
		async (reason) => {
			await state().load();
			await useSession.getState().signOut(reason);
			expect(state().items).toEqual([]);
			expect(unreadCount(state())).toBe(0);
			expect(state().status).toBe("idle");
		},
	);

	it("drops a reply that arrives after the session ended", async () => {
		const pending = state().load();
		state().reset();
		await pending;
		expect(state().items).toEqual([]);
		expect(state().status).toBe("idle");
	});

	it("does not put the old list back when a mark fails after the session ended", async () => {
		await state().load();
		mockClient.controls.failNext = new ApiError("network");
		const pending = state().markRead("n-1");
		state().reset();
		await pending;
		expect(state().items).toEqual([]);

		await state().load();
		mockClient.controls.failNext = new ApiError("network");
		const all = state().markAllRead();
		state().reset();
		await all;
		expect(state().items).toEqual([]);
	});

	it("only undoes the item that failed", async () => {
		await state().load();
		mockClient.controls.failNext = new ApiError("network");
		const first = state().markRead("n-1");
		const second = state().markRead("n-2");
		await Promise.all([first, second]);
		const read = state().items.filter(
			(n) => n.read && ["n-1", "n-2"].includes(n.id),
		);
		expect(read).toHaveLength(1);
	});
});
