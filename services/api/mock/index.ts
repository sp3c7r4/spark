import { ApiError } from "../errors";
import type { ApiClient, PaymentStatus, Profile } from "../types";

export type MockOptions = { delayMs?: number };

/* @info - Test switches. The next call fails, times out or comes back unauthorized, so screens can be checked in their error states. */
export type MockControls = {
	failNext: ApiError | null;
	timeoutNext: boolean;
	unauthorized: boolean;
};

const profile: Profile = {
	firstName: "Satar",
	lastName: "Sarafa",
	phone: "08035550142",
	accountState: "active",
};

export function createMockApi(options: MockOptions = {}) {
	const delay = options.delayMs ?? 400;
	let balance = 24835075;
	const payments = new Map<string, PaymentStatus>();
	const controls: MockControls = {
		failNext: null,
		timeoutNext: false,
		unauthorized: false,
	};

	const wait = () => new Promise<void>((r) => setTimeout(r, delay));

	async function enter(): Promise<void> {
		await wait();
		if (controls.unauthorized) throw new ApiError("unauthorized");
		if (controls.failNext) {
			const error = controls.failNext;
			controls.failNext = null;
			throw error;
		}
	}

	const api: ApiClient = {
		account: {
			async getProfile() {
				await enter();
				return { ...profile };
			},
			async getBalance() {
				await enter();
				return { availableKobo: balance };
			},
		},
		payments: {
			async transfer(request) {
				await enter();
				if (
					!Number.isSafeInteger(request.amountKobo) ||
					request.amountKobo <= 0
				) {
					throw new ApiError("validation", undefined, {
						fields: { amountKobo: "Enter a valid amount" },
					});
				}
				const seen = payments.get(request.idempotencyKey);
				if (seen) {
					return {
						status: seen === "successful" ? "successful" : "pending",
						reference: request.idempotencyKey,
					};
				}
				// A timeout loses the response but the payment still goes through once.
				balance -= request.amountKobo;
				if (controls.timeoutNext) {
					controls.timeoutNext = false;
					payments.set(request.idempotencyKey, "pending");
					return { status: "pending", reference: request.idempotencyKey };
				}
				payments.set(request.idempotencyKey, "successful");
				return { status: "successful", reference: request.idempotencyKey };
			},
			async getStatus(reference) {
				await wait();
				const status = payments.get(reference);
				if (!status)
					throw new ApiError("rejected", "We could not find that payment.");
				if (status === "pending") payments.set(reference, "successful");
				return { status: payments.get(reference) ?? "failed" };
			},
		},
	};

	return { api, controls };
}
