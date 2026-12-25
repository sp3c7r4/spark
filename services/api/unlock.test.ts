import type { ApiError } from "./errors";
import { createApi } from "./index";
import { createMockApi } from "./mock";
import { onUnauthorized, resetUnauthorized } from "./unauthorized";

const fresh = () => createMockApi({ delayMs: 0 });
const fail = (p: Promise<unknown>) =>
	p.then(
		() => null,
		(e: ApiError) => e,
	);

async function account(api: ReturnType<typeof fresh>["api"], pin: string) {
	const phone = "+2348035550142";
	await api.auth.requestOtp(phone);
	const { token } = await api.auth.verifyOtp({ phone, code: "123456" });
	await api.auth.verifyBvn({
		token,
		bvn: "22222222222",
		dateOfBirth: "1995-04-12",
	});
	return api.auth.createAccount({ token, pin, idempotencyKey: "key-1" });
}

describe("unlock", () => {
	it("takes the PIN set at sign-up and returns a new token", async () => {
		const { api } = fresh();
		const made = await account(api, "2580");
		const result = await api.auth.unlock({
			token: made.sessionToken,
			pin: "2580",
		});
		expect(result.profile.firstName).toBe("Satar");
		expect(result.sessionToken).toMatch(/^mock-session-token/);
		expect(result.sessionToken).not.toBe(made.sessionToken);
	});
	it("takes the dev PIN for a token it has not seen", async () => {
		const { api } = fresh();
		await expect(
			api.auth.unlock({ token: "from-last-run", pin: "4829" }),
		).resolves.toHaveProperty("profile");
	});
	it("counts down the tries, then locks for 15 minutes", async () => {
		const { api } = fresh();
		const token = "t";
		const first = await fail(api.auth.unlock({ token, pin: "0000" }));
		expect(first).toMatchObject({ kind: "validation", triesLeft: 2 });
		const second = await fail(api.auth.unlock({ token, pin: "0000" }));
		expect(second).toMatchObject({ kind: "validation", triesLeft: 1 });
		const third = await fail(api.auth.unlock({ token, pin: "0000" }));
		expect(third).toMatchObject({ kind: "locked", retryAfterSeconds: 900 });
	});
	it("stays locked even for the right PIN", async () => {
		const { api } = fresh();
		for (let i = 0; i < 3; i++)
			await fail(api.auth.unlock({ token: "t", pin: "0000" }));
		const error = await fail(api.auth.unlock({ token: "t", pin: "4829" }));
		expect(error?.kind).toBe("locked");
	});
	it("a right PIN resets the count", async () => {
		const { api } = fresh();
		await fail(api.auth.unlock({ token: "t", pin: "0000" }));
		await api.auth.unlock({ token: "t", pin: "4829" });
		const next = await fail(api.auth.unlock({ token: "t", pin: "0000" }));
		expect(next?.triesLeft).toBe(2);
	});
	it("never puts the PIN or token in an error", async () => {
		const { api } = fresh();
		const error = await fail(
			api.auth.unlock({ token: "secret-tok", pin: "7391" }),
		);
		expect(
			JSON.stringify([error?.message, error?.userMessage, error?.fields]),
		).not.toMatch(/7391|secret-tok/);
	});
	it("does not report unauthorized to the session", async () => {
		const mock = fresh();
		const client = createApi({ mode: "mock", isDev: true, adapter: mock.api });
		const spy = jest.fn();
		resetUnauthorized();
		onUnauthorized(spy);
		mock.controls.unauthorized = true;
		const error = await fail(client.auth.unlock({ token: "t", pin: "0000" }));
		expect(error?.kind).not.toBe("unauthorized");
		expect(spy).not.toHaveBeenCalled();
		onUnauthorized(() => {});
	});
});
