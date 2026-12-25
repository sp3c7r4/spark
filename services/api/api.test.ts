import { ApiError } from "./errors";
import { newIdempotencyKey } from "./idempotency";
import { createApi } from "./index";
import { createMockApi } from "./mock";
import { onUnauthorized, resetUnauthorized } from "./unauthorized";

const transfer = (key: string, amountKobo = 100000) => ({
	idempotencyKey: key,
	amountKobo,
	recipientAccount: "0123456789",
	bank: "Test Bank",
});

describe("mock account", () => {
	it("returns the balance as whole kobo", async () => {
		const { api } = createMockApi({ delayMs: 0 });
		const { availableKobo } = await api.account.getBalance();
		expect(Number.isSafeInteger(availableKobo)).toBe(true);
	});
	it("fails with a typed validation error and field messages", async () => {
		const { api, controls } = createMockApi({ delayMs: 0 });
		controls.failNext = new ApiError("validation", undefined, {
			fields: { recipientAccount: "Account number must be 10 digits" },
		});
		const error = await api.account.getBalance().catch((e) => e);
		expect(error).toBeInstanceOf(ApiError);
		expect(error.kind).toBe("validation");
		expect(error.fields.recipientAccount).toMatch(/10 digits/);
	});
	it("never leaks server text through userMessage", () => {
		const error = new ApiError("unknown");
		expect(error.userMessage).not.toMatch(/stack|undefined|null/i);
		expect(error.userMessage.length).toBeGreaterThan(10);
	});
});

describe("mock payments", () => {
	it("returns pending, not failed, when the request times out", async () => {
		const { api, controls } = createMockApi({ delayMs: 0 });
		controls.timeoutNext = true;
		const key = newIdempotencyKey();
		await expect(api.payments.transfer(transfer(key))).resolves.toEqual({
			status: "pending",
			reference: key,
		});
	});
	it("settles a timed-out payment once, and getStatus reports it", async () => {
		const { api, controls } = createMockApi({ delayMs: 0 });
		const before = (await api.account.getBalance()).availableKobo;
		controls.timeoutNext = true;
		const key = newIdempotencyKey();
		await api.payments.transfer(transfer(key));
		expect((await api.payments.getStatus(key)).status).toBe("successful");
		// Retrying with the same key must not charge twice.
		await api.payments.transfer(transfer(key));
		const after = (await api.account.getBalance()).availableKobo;
		expect(before - after).toBe(100000);
	});
	it("treats the same key as one attempt and a new key as a new attempt", async () => {
		const { api } = createMockApi({ delayMs: 0 });
		const before = (await api.account.getBalance()).availableKobo;
		const key = newIdempotencyKey();
		await api.payments.transfer(transfer(key));
		await api.payments.transfer(transfer(key));
		await api.payments.transfer(transfer(newIdempotencyKey()));
		const after = (await api.account.getBalance()).availableKobo;
		expect(before - after).toBe(200000);
	});
	it("rejects non-integer or non-positive kobo", async () => {
		const { api } = createMockApi({ delayMs: 0 });
		await expect(
			api.payments.transfer(transfer("k1", 10.5)),
		).rejects.toMatchObject({
			kind: "validation",
		});
		await expect(
			api.payments.transfer(transfer("k2", 0)),
		).rejects.toMatchObject({
			kind: "validation",
		});
	});
});

describe("idempotency keys", () => {
	it("creates a distinct key per attempt", () => {
		expect(newIdempotencyKey()).not.toBe(newIdempotencyKey());
		expect(newIdempotencyKey()).toMatch(/^[0-9a-f-]{36}$/);
	});
});

describe("unauthorized handling", () => {
	it("ends the session once when several requests come back unauthorized", async () => {
		const handler = jest.fn();
		resetUnauthorized();
		onUnauthorized(handler);
		const api = createApi({ mode: "mock", isDev: true, mock: { delayMs: 0 } });
		const mock = createMockApi({ delayMs: 0 });
		mock.controls.unauthorized = true;
		const guarded = createApi({ mode: "mock", isDev: true, adapter: mock.api });
		const calls = [
			guarded.account.getBalance(),
			guarded.account.getProfile(),
			guarded.account.getBalance(),
		];
		const results = await Promise.allSettled(calls);
		expect(results.every((r) => r.status === "rejected")).toBe(true);
		expect(handler).toHaveBeenCalledTimes(1);
		expect(api).toBeDefined();
	});
});

describe("mode selection", () => {
	it("refuses mock mode in a production build", () => {
		expect(() => createApi({ mode: "mock", isDev: false })).toThrow(/mock/i);
	});
	it("allows mock mode in development", () => {
		expect(() => createApi({ mode: "mock", isDev: true })).not.toThrow();
	});
	it("does not have a live adapter yet", () => {
		expect(() => createApi({ mode: "live", isDev: true })).toThrow(/live/i);
	});
});
