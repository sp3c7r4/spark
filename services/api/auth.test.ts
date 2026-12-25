import { ApiError, describeWait } from "./errors";
import { newIdempotencyKey } from "./idempotency";
import { createApi } from "./index";
import { createMockApi } from "./mock";
import { onUnauthorized, resetUnauthorized } from "./unauthorized";

const PHONE = "+2348035550142";
const GOOD_CODE = "123456";
const GOOD_BVN = "22222222222";
const DOB = "1995-04-12";

const fresh = () => createMockApi({ delayMs: 0 });

async function verified(api: ReturnType<typeof fresh>["api"]) {
	await api.auth.requestOtp(PHONE);
	return (await api.auth.verifyOtp({ phone: PHONE, code: GOOD_CODE })).token;
}
async function identified(api: ReturnType<typeof fresh>["api"]) {
	const token = await verified(api);
	await api.auth.verifyBvn({ token, bvn: GOOD_BVN, dateOfBirth: DOB });
	return token;
}
const fail = (p: Promise<unknown>) =>
	p.then(
		() => null,
		(e: ApiError) => e,
	);

describe("requestOtp", () => {
	it("tells the app how long to wait before a resend", async () => {
		const { api } = fresh();
		await expect(api.auth.requestOtp(PHONE)).resolves.toEqual({
			resendInSeconds: 60,
		});
	});
	it("rejects a phone number that is not Nigerian mobile", async () => {
		const { api } = fresh();
		const error = await fail(api.auth.requestOtp("+2341234567890"));
		expect(error?.kind).toBe("validation");
		expect(error?.fields.phone).toBeTruthy();
	});
	it("allows the first send and 3 resends, then locks", async () => {
		const { api } = fresh();
		for (let i = 0; i < 4; i++) await api.auth.requestOtp(PHONE);
		const error = await fail(api.auth.requestOtp(PHONE));
		expect(error?.kind).toBe("locked");
		expect(error?.retryAfterSeconds).toBeGreaterThan(0);
	});
	it("counts resends per phone number", async () => {
		const { api } = fresh();
		for (let i = 0; i < 4; i++) await api.auth.requestOtp(PHONE);
		await expect(api.auth.requestOtp("+2349035550142")).resolves.toBeDefined();
	});
});

describe("verifyOtp", () => {
	it("gives a token for the right code", async () => {
		const { api } = fresh();
		await api.auth.requestOtp(PHONE);
		const { token } = await api.auth.verifyOtp({
			phone: PHONE,
			code: GOOD_CODE,
		});
		expect(token.length).toBeGreaterThan(10);
	});
	it("fails with a validation error on the code field for a wrong code", async () => {
		const { api } = fresh();
		await api.auth.requestOtp(PHONE);
		const error = await fail(
			api.auth.verifyOtp({ phone: PHONE, code: "000000" }),
		);
		expect(error?.kind).toBe("validation");
		expect(error?.fields.code).toBe(
			"That code isn’t right. Check it and try again.",
		);
	});
	it("locks for 900 seconds after 5 wrong codes, even for the right one", async () => {
		const { api } = fresh();
		await api.auth.requestOtp(PHONE);
		for (let i = 0; i < 5; i++)
			await fail(api.auth.verifyOtp({ phone: PHONE, code: "000000" }));
		const error = await fail(
			api.auth.verifyOtp({ phone: PHONE, code: GOOD_CODE }),
		);
		expect(error?.kind).toBe("locked");
		expect(error?.retryAfterSeconds).toBeLessThanOrEqual(900);
		expect(error?.retryAfterSeconds).toBeGreaterThan(890);
	});
	it("does not count a right code against the limit", async () => {
		const { api } = fresh();
		await api.auth.requestOtp(PHONE);
		for (let i = 0; i < 4; i++)
			await fail(api.auth.verifyOtp({ phone: PHONE, code: "000000" }));
		await expect(
			api.auth.verifyOtp({ phone: PHONE, code: GOOD_CODE }),
		).resolves.toBeDefined();
	});
	it("needs a code to have been requested", async () => {
		const { api } = fresh();
		const error = await fail(
			api.auth.verifyOtp({ phone: PHONE, code: GOOD_CODE }),
		);
		expect(error?.kind).toBe("validation");
	});
});

describe("verifyBvn", () => {
	it("gives the first name when the details match", async () => {
		const { api } = fresh();
		const token = await verified(api);
		await expect(
			api.auth.verifyBvn({ token, bvn: GOOD_BVN, dateOfBirth: DOB }),
		).resolves.toEqual({
			firstName: "Satar",
		});
	});
	it("fails on the bvn field when they do not match", async () => {
		const { api } = fresh();
		const token = await verified(api);
		const error = await fail(
			api.auth.verifyBvn({ token, bvn: "11111111111", dateOfBirth: DOB }),
		);
		expect(error?.kind).toBe("validation");
		expect(error?.fields.bvn).toBe(
			"We could not match these details. Check your BVN and date of birth.",
		);
	});
	it("locks after 3 failed checks", async () => {
		const { api } = fresh();
		const token = await verified(api);
		for (let i = 0; i < 3; i++)
			await fail(
				api.auth.verifyBvn({ token, bvn: "11111111111", dateOfBirth: DOB }),
			);
		const error = await fail(
			api.auth.verifyBvn({ token, bvn: GOOD_BVN, dateOfBirth: DOB }),
		);
		expect(error?.kind).toBe("locked");
	});
	it("rejects a token that was never issued", async () => {
		const { api } = fresh();
		const error = await fail(
			api.auth.verifyBvn({ token: "nope", bvn: GOOD_BVN, dateOfBirth: DOB }),
		);
		expect(error?.kind).toBe("rejected");
	});
});

describe("createAccount", () => {
	it("returns the signed in profile and a session token", async () => {
		const { api } = fresh();
		const token = await identified(api);
		const result = await api.auth.createAccount({
			token,
			pin: "2705",
			idempotencyKey: newIdempotencyKey(),
		});
		expect(result.profile).toMatchObject({
			firstName: "Satar",
			phone: "08035550142",
			accountState: "active",
		});
		expect(result.sessionToken.length).toBeGreaterThan(10);
	});
	it("returns the same account for the same key, and makes one", async () => {
		const { api } = fresh();
		const token = await identified(api);
		const key = newIdempotencyKey();
		const first = await api.auth.createAccount({
			token,
			pin: "2705",
			idempotencyKey: key,
		});
		const second = await api.auth.createAccount({
			token,
			pin: "2705",
			idempotencyKey: key,
		});
		expect(second).toEqual(first);
	});
	it("still creates the account when the reply times out, and a retry with the key finds it", async () => {
		const { api, controls } = fresh();
		const token = await identified(api);
		const key = newIdempotencyKey();
		controls.timeoutNext = true;
		const error = await fail(
			api.auth.createAccount({ token, pin: "2705", idempotencyKey: key }),
		);
		expect(error?.kind).toBe("timeout");
		await expect(
			api.auth.createAccount({ token, pin: "2705", idempotencyKey: key }),
		).resolves.toMatchObject({
			profile: { firstName: "Satar" },
		});
	});
	it("rejects a token whose identity was not checked", async () => {
		const { api } = fresh();
		const token = await verified(api);
		const error = await fail(
			api.auth.createAccount({
				token,
				pin: "2705",
				idempotencyKey: newIdempotencyKey(),
			}),
		);
		expect(error?.kind).toBe("rejected");
	});
	it("rejects a token that was never issued", async () => {
		const { api } = fresh();
		const error = await fail(
			api.auth.createAccount({
				token: "nope",
				pin: "2705",
				idempotencyKey: newIdempotencyKey(),
			}),
		);
		expect(error?.kind).toBe("rejected");
	});
	it("refuses a PIN that is not 4 digits or is too easy", async () => {
		const { api } = fresh();
		const token = await identified(api);
		for (const pin of ["12", "abcd", "1111", "1234"]) {
			const error = await fail(
				api.auth.createAccount({
					token,
					pin,
					idempotencyKey: newIdempotencyKey(),
				}),
			);
			expect(error?.kind).toBe("validation");
			expect(error?.fields.pin).toBeTruthy();
		}
	});
	it("makes the account readable afterwards", async () => {
		const { api } = fresh();
		const token = await identified(api);
		await api.auth.createAccount({
			token,
			pin: "2705",
			idempotencyKey: newIdempotencyKey(),
		});
		expect(await api.account.getDetails()).toEqual({
			accountNumber: "3104882651",
			bankName: "Paga",
			accountName: "Satar Sarafa",
		});
		expect((await api.account.getProfile()).phone).toBe("08035550142");
	});
});

describe("sign-up data stays out of errors", () => {
	it("never repeats a code, BVN, PIN or token", async () => {
		const { api } = fresh();
		await api.auth.requestOtp(PHONE);
		const token = (await api.auth.verifyOtp({ phone: PHONE, code: GOOD_CODE }))
			.token;
		const errors = [
			await fail(api.auth.verifyOtp({ phone: PHONE, code: "654321" })),
			await fail(
				api.auth.verifyBvn({ token, bvn: "11111111111", dateOfBirth: DOB }),
			),
			await fail(
				api.auth.createAccount({
					token,
					pin: "8642",
					idempotencyKey: "key-abc-123",
				}),
			),
			await fail(
				api.auth.verifyBvn({
					token: "tok-xyz-987",
					bvn: "33333333333",
					dateOfBirth: DOB,
				}),
			),
		];
		for (const error of errors) {
			expect(error).toBeInstanceOf(ApiError);
			const text = JSON.stringify([
				error?.message,
				error?.userMessage,
				error?.fields,
			]);
			for (const secret of [
				"654321",
				"11111111111",
				"8642",
				"key-abc-123",
				"tok-xyz-987",
				"33333333333",
				token,
			]) {
				expect(text).not.toContain(secret);
			}
		}
	});
});

describe("through the gateway", () => {
	it("passes auth calls on and does not end a session when they fail", async () => {
		resetUnauthorized();
		const handler = jest.fn();
		onUnauthorized(handler);
		const { api, controls } = fresh();
		controls.unauthorized = true;
		const client = createApi({ mode: "mock", isDev: true, adapter: api });
		await expect(client.auth.requestOtp(PHONE)).resolves.toEqual({
			resendInSeconds: 60,
		});
		expect(handler).not.toHaveBeenCalled();
	});
	it("applies failNext to the next auth call", async () => {
		const { api, controls } = fresh();
		controls.failNext = new ApiError("network");
		const error = await fail(api.auth.requestOtp(PHONE));
		expect(error?.kind).toBe("network");
	});
});

describe("describeWait", () => {
	it.each([
		[900, "15 minutes"],
		[3600, "1 hour"],
		[60, "1 minute"],
		[120, "2 minutes"],
		[7200, "2 hours"],
		[30, "less than a minute"],
		[0, "a little while"],
	])("says %i seconds as %s", (seconds, words) => {
		expect(describeWait(seconds)).toBe(words);
	});
	it("gives locked errors their own wording", () => {
		const error = new ApiError("locked", undefined, { retryAfterSeconds: 900 });
		expect(error.kind).toBe("locked");
		expect(error.retryAfterSeconds).toBe(900);
		expect(error.userMessage).toMatch(/too many/i);
	});
});
