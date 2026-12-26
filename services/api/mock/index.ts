import { formatAccountNumber } from "../../../lib/account";
import { formatKobo } from "../../../lib/money";
import { isWeakPin } from "../../../lib/pin";
import { ApiError } from "../errors";
import type {
	AccountDetails,
	ActivityItem,
	ApiClient,
	PaymentStatus,
	Profile,
	TransactionDetail,
} from "../types";
import { createBillsMock, PAY_LOCK_KEY } from "./bills";
import { createChatMock } from "./chat";
import { seedActivity, seedNotifications } from "./seed";
import { createTransfersMock } from "./transfers";

export type MockOptions = { delayMs?: number };

/* @info - Test switches. The next call fails, times out or comes back unauthorized, so screens can be checked in their error states. */
export type MockControls = {
	failNext: ApiError | null;
	timeoutNext: boolean;
	/** The next bill payment is accepted but still pending. */
	pendingNext: boolean;
	unauthorized: boolean;
	/** The next bill photo cannot be read. */
	unreadableNext: boolean;
};

/* @info - Development numbers for trying the sign-up screens. Code 123456 is right, BVN 22222222222 matches, anything else does not. Limits: 5 wrong codes lock for 15 minutes, a 4th resend is refused, 3 failed BVN checks lock for 15 minutes. */
const RIGHT_CODE = "123456";
const RIGHT_BVN = "22222222222";
const LOCK_SECONDS = 900;
const MAX_SENDS = 4;
const MAX_WRONG_CODES = 5;
const MAX_BVN_FAILS = 3;
const MAX_WRONG_PINS = 3;
/* @info - A token the mock has not seen (the app was reloaded) accepts this PIN. The counts live in memory, so a reload resets them. The live server must count wrong PINs per account, not per token string. */
const DEV_PIN = "4829";

const details: AccountDetails = {
	accountNumber: "3104882651",
	bankName: "Paga",
	accountName: "Satar Sarafa",
};

type SignupSession = { phone: string; bvnOk: boolean; bvnFails: number };
type Created = { profile: Profile; sessionToken: string };

const baseProfile: Profile = {
	firstName: "Satar",
	lastName: "Sarafa",
	phone: "08035550142",
	accountState: "active",
	nickname: "Satar",
	email: "satar@example.com",
};

/** Whole kobo. */
const MAX_DAILY_LIMIT_KOBO = 5_000_000 * 100;
const LIMIT_OPTIONS_KOBO = [50_000, 100_000, 200_000, 500_000].map(
	(n) => n * 100,
);

export function createMockApi(options: MockOptions = {}) {
	let profile: Profile = { ...baseProfile };
	const delay = options.delayMs ?? 400;
	let balance = 24835075;
	const activity = seedActivity(new Date(), balance);
	const notes = seedNotifications(new Date());
	/* @info - The list holds the plain item without the detail rows. */
	const toItem = ({
		bankName: _b,
		people: _p,
		money: _m,
		ids: _i,
		...item
	}: TransactionDetail): ActivityItem => ({ ...item });
	const payments = new Map<string, PaymentStatus>();
	const controls: MockControls = {
		failNext: null,
		timeoutNext: false,
		pendingNext: false,
		unauthorized: false,
		unreadableNext: false,
	};

	const wait = () => new Promise<void>((r) => setTimeout(r, delay));

	const sends = new Map<string, number>();
	const wrongCodes = new Map<string, number>();
	const lockedUntil = new Map<string, number>();
	const signups = new Map<string, SignupSession>();
	const created = new Map<string, Created>();
	const pins = new Map<string, string>();
	const wrongPins = new Map<string, number>();
	/* @info - The PIN the user chose at sign-up or used to unlock, so a payment can check it. A reload forgets it and the dev PIN applies. */
	let userPin: string | null = null;
	let wrongPayPins = 0;
	let issued = 0;

	async function enter(): Promise<void> {
		await wait();
		if (controls.unauthorized) throw new ApiError("unauthorized");
		if (controls.failNext) {
			const error = controls.failNext;
			controls.failNext = null;
			throw error;
		}
	}

	/* @info - Sign-up calls happen before there is a session, so a bad session must not be reported for them. */
	async function enterPublic(): Promise<void> {
		await wait();
		if (controls.failNext) {
			const error = controls.failNext;
			controls.failNext = null;
			throw error;
		}
	}

	const locked = (key: string): ApiError | null => {
		const until = lockedUntil.get(key);
		if (!until) return null;
		const left = Math.ceil((until - Date.now()) / 1000);
		if (left <= 0) {
			lockedUntil.delete(key);
			return null;
		}
		return new ApiError("locked", undefined, { retryAfterSeconds: left });
	};
	const lock = (key: string, seconds = LOCK_SECONDS) => {
		lockedUntil.set(key, Date.now() + seconds * 1000);
		return new ApiError("locked", undefined, { retryAfterSeconds: seconds });
	};
	const expired = () =>
		new ApiError("rejected", "Your sign-up has expired. Please start again.");

	let dailyLimit = 200_000 * 100;
	const startOfToday = () => {
		const n = new Date();
		return new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime();
	};
	/* @info - What was spent today is worked out from Activity, so transfers, bills and the limit screen all agree. A payment that failed spent nothing. */
	const usedToday = () =>
		activity
			.filter(
				(i) =>
					i.amountKobo < 0 &&
					i.status !== "failed" &&
					Date.parse(i.createdAt) >= startOfToday(),
			)
			.reduce((sum, i) => sum - i.amountKobo, 0);
	const remainingToday = () => Math.max(0, dailyLimit - usedToday());
	/* @info - The one place that says no to a payment: a frozen account, or a total over what is left of the daily limit. */
	const guardSpend = (totalKobo: number) => {
		if (profile.accountState === "frozen") {
			throw new ApiError(
				"rejected",
				"Your account is frozen. Unfreeze it in Settings to send money.",
			);
		}
		if (totalKobo > remainingToday()) {
			throw new ApiError(
				"rejected",
				`That’s over your limit. You have ${formatKobo(remainingToday(), true)} left today.`,
			);
		}
	};
	const me = () => ({
		label: "From",
		value: `${profile.firstName} ${profile.lastName}`,
		sub: `Spark, ${formatAccountNumber(details.accountNumber)}`,
	});
	const verifyPin = (pin: string) => {
		const already = locked(PAY_LOCK_KEY);
		if (already) throw already;
		if (pin !== (userPin ?? DEV_PIN)) {
			wrongPayPins += 1;
			if (wrongPayPins >= MAX_WRONG_PINS) {
				wrongPayPins = 0;
				throw lock(PAY_LOCK_KEY);
			}
			throw new ApiError("validation", undefined, {
				triesLeft: MAX_WRONG_PINS - wrongPayPins,
			});
		}
		wrongPayPins = 0;
	};

	const billsMock = createBillsMock({
		enter,
		controls,
		getBalance: () => balance,
		setBalance: (kobo) => {
			balance = kobo;
		},
		activity,
		guardSpend,
		me,
		verifyPin,
	});

	const transfersMock = createTransfersMock({
		enter,
		controls,
		getBalance: () => balance,
		setBalance: (kobo) => {
			balance = kobo;
		},
		activity,
		verifyPin,
		guardSpend,
		remainingToday,
		me,
	});

	const chatMock = createChatMock({
		enter,
		phone: () => profile.phone,
		unreadable: () => {
			const was = controls.unreadableNext;
			controls.unreadableNext = false;
			return was;
		},
	});

	/* @info - Runs a pay call and tells chat history how it ended. A timeout may still have charged, so it counts as pending. */
	async function tracked<
		R extends { status: "successful" | "pending"; transactionId: string },
	>(turn: string | undefined, run: () => Promise<R>): Promise<R> {
		try {
			const result = await run();
			chatMock.settle(turn, result);
			return result;
		} catch (e) {
			if (e instanceof ApiError) chatMock.settle(turn, e);
			throw e;
		}
	}

	const api: ApiClient = {
		auth: {
			async requestOtp(phone) {
				await enterPublic();
				if (!/^\+234[789]\d{9}$/.test(phone)) {
					throw new ApiError("validation", undefined, {
						fields: { phone: "Enter a valid phone number." },
					});
				}
				const already = locked(`send:${phone}`);
				if (already) throw already;
				const count = sends.get(phone) ?? 0;
				if (count >= MAX_SENDS) throw lock(`send:${phone}`, 3600);
				sends.set(phone, count + 1);
				return { resendInSeconds: 60 };
			},
			async verifyOtp({ phone, code }) {
				await enterPublic();
				const already = locked(`code:${phone}`);
				if (already) throw already;
				if (!sends.has(phone)) {
					throw new ApiError("validation", undefined, {
						fields: { code: "Request a code first." },
					});
				}
				if (code !== RIGHT_CODE) {
					const wrong = (wrongCodes.get(phone) ?? 0) + 1;
					wrongCodes.set(phone, wrong);
					if (wrong >= MAX_WRONG_CODES) throw lock(`code:${phone}`);
					throw new ApiError("validation", undefined, {
						fields: { code: "That code isn’t right. Check it and try again." },
					});
				}
				wrongCodes.delete(phone);
				issued += 1;
				const token = `mock-signup-token-${issued}-${Math.random().toString(36).slice(2, 10)}`;
				signups.set(token, { phone, bvnOk: false, bvnFails: 0 });
				return { token };
			},
			async verifyBvn({ token, bvn }) {
				await enterPublic();
				const signup = signups.get(token);
				if (!signup) throw expired();
				const already = locked(`bvn:${token}`);
				if (already) throw already;
				if (bvn !== RIGHT_BVN) {
					signup.bvnFails += 1;
					if (signup.bvnFails >= MAX_BVN_FAILS) throw lock(`bvn:${token}`);
					throw new ApiError("validation", undefined, {
						fields: {
							bvn: "We could not match these details. Check your BVN and date of birth.",
						},
					});
				}
				signup.bvnOk = true;
				return { firstName: "Satar" };
			},
			async createAccount({ token, pin, idempotencyKey }) {
				await enterPublic();
				const seen = created.get(idempotencyKey);
				if (seen) return seen;
				const signup = signups.get(token);
				if (!signup?.bvnOk) throw expired();
				if (!/^\d{4}$/.test(pin) || isWeakPin(pin)) {
					throw new ApiError("validation", undefined, {
						fields: { pin: "Choose a PIN that is harder to guess." },
					});
				}
				const national = signup.phone.replace(/^\+234/, "");
				profile = {
					firstName: "Satar",
					lastName: "Sarafa",
					phone: `0${national}`,
					accountState: "active",
				};
				const result: Created = {
					profile: { ...profile },
					sessionToken: `mock-session-token-${Math.random().toString(36).slice(2, 10)}`,
				};
				// A timeout loses the reply but the account is still made, once.
				created.set(idempotencyKey, result);
				pins.set(result.sessionToken, pin);
				userPin = pin;
				signups.delete(token);
				if (controls.timeoutNext) {
					controls.timeoutNext = false;
					throw new ApiError("timeout");
				}
				return result;
			},
			async unlock({ token, pin }) {
				await enterPublic();
				const already = locked(`pin:${token}`);
				if (already) throw already;
				if (pin !== (pins.get(token) ?? DEV_PIN)) {
					const wrong = (wrongPins.get(token) ?? 0) + 1;
					wrongPins.set(token, wrong);
					if (wrong >= MAX_WRONG_PINS) {
						wrongPins.delete(token);
						throw lock(`pin:${token}`);
					}
					throw new ApiError("validation", undefined, {
						triesLeft: MAX_WRONG_PINS - wrong,
					});
				}
				wrongPins.delete(token);
				const sessionToken = `mock-session-token-${Math.random().toString(36).slice(2, 10)}`;
				pins.set(sessionToken, pin);
				userPin = pin;
				return { profile: { ...profile }, sessionToken };
			},
		},
		account: {
			async getProfile() {
				await enter();
				return { ...profile };
			},
			async getBalance() {
				await enter();
				return { availableKobo: balance };
			},
			async getDetails() {
				await enter();
				return { ...details };
			},
			async getActivity({ limit } = {}) {
				await enter();
				const count = Math.max(0, Math.floor(limit ?? activity.length));
				return activity.slice(0, count).map(toItem);
			},
			async freeze({ pin }) {
				await enter();
				verifyPin(pin);
				profile = { ...profile, accountState: "frozen" };
				return { ...profile };
			},
			async unfreeze({ pin }) {
				await enter();
				verifyPin(pin);
				profile = { ...profile, accountState: "active" };
				return { ...profile };
			},
			async updateProfile({ nickname, email }) {
				await enter();
				const nick = nickname.trim();
				const mail = email.trim();
				const fields: Record<string, string> = {};
				if (!nick || nick.length > 30) {
					fields.nickname = "Enter a name up to 30 letters.";
				}
				if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail) || mail.length > 120) {
					fields.email = "Enter a valid email.";
				}
				if (Object.keys(fields).length) {
					throw new ApiError("validation", undefined, { fields });
				}
				profile = { ...profile, nickname: nick, email: mail };
				return { ...profile };
			},
			async getTransaction(id) {
				await enter();
				const found = activity.find((item) => item.id === id);
				if (!found) {
					throw new ApiError("rejected", "We could not find that transaction.");
				}
				return JSON.parse(JSON.stringify(found)) as TransactionDetail;
			},
		},
		transfers: {
			...transfersMock,
			send: (r) => tracked(r.chatTurn, () => transfersMock.send(r)),
		},
		chat: chatMock,
		limits: {
			async get() {
				await enter();
				return {
					dailyKobo: dailyLimit,
					usedTodayKobo: usedToday(),
					remainingTodayKobo: remainingToday(),
					optionsKobo: [...LIMIT_OPTIONS_KOBO],
				};
			},
			async set({ dailyKobo, pin }) {
				await enter();
				if (
					!Number.isSafeInteger(dailyKobo) ||
					dailyKobo <= 0 ||
					dailyKobo > MAX_DAILY_LIMIT_KOBO
				) {
					throw new ApiError("validation", undefined, {
						fields: { limit: "Choose a limit up to ₦5,000,000." },
					});
				}
				verifyPin(pin);
				dailyLimit = dailyKobo;
				return {
					dailyKobo: dailyLimit,
					usedTodayKobo: usedToday(),
					remainingTodayKobo: remainingToday(),
					optionsKobo: [...LIMIT_OPTIONS_KOBO],
				};
			},
		},
		bills: {
			...billsMock,
			pay: (r) => tracked(r.chatTurn, () => billsMock.pay(r)),
		},
		notifications: {
			async list() {
				await enter();
				return notes.map((n) => ({ ...n, target: { ...n.target } }));
			},
			async markRead(id) {
				await enter();
				const note = notes.find((n) => n.id === id);
				if (note) note.read = true;
			},
			async markAllRead() {
				await enter();
				for (const note of notes) note.read = true;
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
