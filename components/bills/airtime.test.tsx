import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { BackHandler, Share } from "react-native";
import { ApiError } from "../../services/api";
import { createMockApi } from "../../services/api/mock";
import type { PayBillRequest } from "../../services/api/types";
import { useSession } from "../../stores/session";
import { renderThemed } from "../ui/test-utils";
import { AirtimeScreen } from "./airtime-screen";

const mockRouter = {
	push: jest.fn(),
	replace: jest.fn(),
	back: jest.fn(),
	canGoBack: jest.fn(() => true),
};
jest.mock("expo-router", () => ({ useRouter: () => mockRouter }));
jest.mock("expo-clipboard", () => ({ setStringAsync: jest.fn() }));

let mockClient = createMockApi({ delayMs: 0 });
jest.mock("../../services/api", () => ({
	...jest.requireActual("../../services/api"),
	getApi: () => mockClient.api,
}));

let shareSpy: jest.SpyInstance;
let backSpy: jest.SpyInstance;
beforeEach(() => {
	backHandlers = [];
	backSpy = jest
		.spyOn(BackHandler, "addEventListener")
		.mockImplementation((_event, handler) => {
			backHandlers.push(handler as unknown as () => boolean | undefined);
			return {
				remove: () => {
					backHandlers = backHandlers.filter((h) => (h as unknown) !== handler);
				},
			};
		});
	jest.useFakeTimers({
		advanceTimers: true,
		now: new Date(2026, 11, 25, 18, 30),
	});
	mockClient = createMockApi({ delayMs: 0 });
	shareSpy = jest
		.spyOn(Share, "share")
		.mockResolvedValue({ action: "sharedAction", activityType: undefined });
	for (const fn of [mockRouter.push, mockRouter.replace, mockRouter.back])
		fn.mockClear();
	mockRouter.canGoBack.mockReturnValue(true);
});
afterEach(() => {
	backSpy.mockRestore();
	shareSpy.mockRestore();
	jest.useRealTimers();
});

/* @info - The test runtime has no hardware back button, so the handlers the screen registers are kept here and run by hand, the latest first. */
let backHandlers: (() => boolean | null | undefined)[] = [];
const pressBack = () => {
	for (const h of [...backHandlers].reverse()) if (h()) return;
};
const btn = (name: string | RegExp) => screen.getByRole("button", { name });
async function open() {
	await renderThemed(<AirtimeScreen />);
	await screen.findByLabelText("Phone number");
}
const type = (label: string, text: string) =>
	fireEvent.changeText(screen.getByLabelText(label), text);
async function pin(digits: string) {
	for (const d of digits) await fireEvent.press(btn(d));
}
async function toReview(phone = "08035550142", amount = "₦1,000") {
	await open();
	await type("Phone number", phone);
	await fireEvent.press(btn(amount));
	await fireEvent.press(btn("Continue"));
	await screen.findByText("Review payment");
}
async function toPin() {
	await toReview();
	await fireEvent.press(btn("Approve"));
	await screen.findByText("Enter your PIN");
}
const selected = (name: string) =>
	btn(name).props.accessibilityState.selected as boolean;

describe("Airtime form", () => {
	it("shows the four networks from the catalog, MTN first", async () => {
		await open();
		for (const n of ["MTN", "Airtel", "Glo", "T2"]) expect(btn(n)).toBeTruthy();
		expect(selected("MTN")).toBe(true);
	});

	it("picks the network from the first four digits", async () => {
		await open();
		await type("Phone number", "0802");
		expect(selected("Airtel")).toBe(true);
		await type("Phone number", "0805");
		expect(selected("Glo")).toBe(true);
		await type("Phone number", "0809");
		expect(selected("T2")).toBe(true);
		await type("Phone number", "0803");
		expect(selected("MTN")).toBe(true);
	});

	it("keeps a network picked by hand while the prefix stays the same", async () => {
		await open();
		await type("Phone number", "0803");
		await fireEvent.press(btn("Glo"));
		await type("Phone number", "08035");
		expect(selected("Glo")).toBe(true);
	});

	it("formats the number as it is typed", async () => {
		await open();
		await type("Phone number", "08035550142");
		expect(screen.getByLabelText("Phone number").props.value).toBe(
			"0803 555 0142",
		);
	});

	it("keeps Continue off until the number is 11 digits and the amount is good", async () => {
		await open();
		const off = () => btn("Continue").props.accessibilityState.disabled;
		expect(off()).toBe(true);
		await type("Phone number", "0803555014");
		await fireEvent.press(btn("₦1,000"));
		expect(off()).toBe(true);
		await type("Phone number", "08035550142");
		expect(off()).toBe(false);
	});

	it("shows the balance, then the least you can buy, then the balance limit", async () => {
		await open();
		expect(screen.getByText("Balance ₦248,350.75")).toBeTruthy();
		await type("Amount", "20");
		expect(screen.getByText("The least you can buy is ₦50.")).toBeTruthy();
		await type("Amount", "9999999");
		expect(screen.getByText("That’s more than your balance.")).toBeTruthy();
	});

	it("takes the amount from a quick amount", async () => {
		await open();
		await fireEvent.press(btn("₦500"));
		expect(screen.getByLabelText("Amount").props.value).toBe("₦500");
		expect(selected("₦500")).toBe(true);
	});

	it("keeps Continue off below the minimum and over the balance", async () => {
		await open();
		await type("Phone number", "08035550142");
		await type("Amount", "20");
		expect(btn("Continue").props.accessibilityState.disabled).toBe(true);
		await type("Amount", "9999999");
		expect(btn("Continue").props.accessibilityState.disabled).toBe(true);
	});
});

describe("Data tab", () => {
	it("shows plans of the period from the API and keeps one chosen", async () => {
		await open();
		await fireEvent.press(btn("Data"));
		expect(selected("Data")).toBe(true);
		expect(screen.getByText("110MB")).toBeTruthy();
		await fireEvent.press(btn("Weekly"));
		expect(screen.getByText("3GB")).toBeTruthy();
		expect(screen.queryByText("110MB")).toBeNull();
		await fireEvent.press(btn(/3GB, 7 days, ₦1,500/));
		expect(selected("Weekly")).toBe(true);
		expect(btn(/3GB, 7 days/).props.accessibilityState.selected).toBe(true);
	});

	it("forgets the plan when the period or the network changes", async () => {
		await open();
		await type("Phone number", "08035550142");
		await fireEvent.press(btn("Data"));
		await fireEvent.press(btn(/110MB/));
		expect(btn("Continue").props.accessibilityState.disabled).toBe(false);
		await fireEvent.press(btn("Weekly"));
		expect(btn("Continue").props.accessibilityState.disabled).toBe(true);
		await fireEvent.press(btn(/1GB, 7 days/));
		await fireEvent.press(btn("Glo"));
		expect(btn("Continue").props.accessibilityState.disabled).toBe(true);
	});

	it("pays the plan price from the catalog", async () => {
		await open();
		await type("Phone number", "08035550142");
		await fireEvent.press(btn("Data"));
		await fireEvent.press(btn("Monthly"));
		await fireEvent.press(btn(/7GB, 30 days, ₦3,500/));
		await fireEvent.press(btn("Continue"));
		await screen.findByText("Review payment");
		expect(screen.getAllByText("₦3,500.00").length).toBeGreaterThan(0);
		expect(screen.getByText("MTN 7GB data")).toBeTruthy();
	});
});

describe("Everything on the form comes from the API", () => {
	const custom = async () => {
		const real = await mockClient.api.bills.catalog();
		mockClient.api.bills.catalog = async () => ({
			...real,
			airtime: { minKobo: 7000, quickKobo: [30000] },
			networks: real.networks.map((n) =>
				n.id === "glo"
					? { ...n, prefixes: ["0803"] }
					: {
							...n,
							prefixes: n.prefixes.filter((p) => p !== "0803"),
							plans: n.plans.map((p) => ({ ...p, priceKobo: 123400 })),
						},
			),
		});
	};

	it("takes the minimum and the quick amounts from the catalog", async () => {
		await custom();
		await open();
		expect(btn("₦300")).toBeTruthy();
		expect(screen.queryByRole("button", { name: "₦1,000" })).toBeNull();
		await type("Amount", "60");
		expect(screen.getByText("The least you can buy is ₦70.")).toBeTruthy();
	});

	it("takes the network prefixes from the catalog", async () => {
		await custom();
		await open();
		await type("Phone number", "0803");
		expect(selected("Glo")).toBe(true);
	});

	it("takes data prices from the catalog", async () => {
		await custom();
		await open();
		await fireEvent.press(btn("Data"));
		expect(screen.getAllByText("₦1,234")).toHaveLength(3);
	});

	it("shows the quote's total on the PIN sheet too", async () => {
		const real = mockClient.api.bills.quote;
		mockClient.api.bills.quote = async (r) => ({
			...(await real(r)),
			feeKobo: 5000,
			totalKobo: 105000,
		});
		await toPin();
		expect(screen.getByText("₦1,050.00 for MTN airtime")).toBeTruthy();
	});
});

describe("Review and approve", () => {
	it("shows exactly what the quote says, not its own sums", async () => {
		const real = mockClient.api.bills.quote;
		mockClient.api.bills.quote = async (r) => ({
			...(await real(r)),
			feeKobo: 5000,
			totalKobo: 105000,
		});
		await toReview();
		// The big total at the top and the Total row both say what the quote said.
		expect(screen.getAllByText("₦1,050.00")).toHaveLength(2);
		expect(screen.getByText("₦1,000.00")).toBeTruthy();
		expect(screen.getByText("₦50.00")).toBeTruthy();
		expect(screen.getByText("MTN airtime")).toBeTruthy();
		expect(screen.getByText("0803 555 0142")).toBeTruthy();
	});

	it("Decline closes the sheet and keeps the form", async () => {
		await toReview();
		await fireEvent.press(btn("Decline"));
		expect(screen.queryByText("Review payment")).toBeNull();
		expect(screen.getByLabelText("Phone number").props.value).toBe(
			"0803 555 0142",
		);
		expect(screen.getByLabelText("Amount").props.value).toBe("₦1,000");
	});

	it("says so under Continue when the quote fails, and opens no sheet", async () => {
		await open();
		await type("Phone number", "08035550142");
		await fireEvent.press(btn("₦1,000"));
		mockClient.controls.failNext = new ApiError("network");
		await fireEvent.press(btn("Continue"));
		expect(await screen.findByText(/No connection/)).toBeTruthy();
		expect(screen.queryByText("Review payment")).toBeNull();
	});

	it("Android Back goes PIN to Review to the form, sending nothing", async () => {
		const pay = jest.spyOn(mockClient.api.bills, "pay");
		await toPin();
		await act(async () => {
			pressBack();
		});
		expect(await screen.findByText("Review payment")).toBeTruthy();
		await act(async () => {
			pressBack();
		});
		await waitFor(() =>
			expect(screen.queryByText("Review payment")).toBeNull(),
		);
		expect(pay).not.toHaveBeenCalled();
	});
});

describe("PIN", () => {
	it("pays once with the key and the PIN, then shows Airtime sent", async () => {
		const pay = jest.spyOn(mockClient.api.bills, "pay");
		await toPin();
		await pin("4829");
		expect(await screen.findByText("Airtime sent")).toBeTruthy();
		expect(pay).toHaveBeenCalledTimes(1);
		const req = pay.mock.calls[0]?.[0] as PayBillRequest;
		expect(req).toMatchObject({
			kind: "airtime",
			network: "mtn",
			phone: "08035550142",
			amountKobo: 100000,
			pin: "4829",
		});
		expect(req.idempotencyKey).toBeTruthy();
		expect(screen.getByText("Phone number")).toBeTruthy();
		// Once in the sentence under the title and once in the receipt row.
		expect(screen.getAllByText("0803 555 0142")).toHaveLength(2);
		expect(screen.getByText("You paid")).toBeTruthy();
	});

	it("says Wrong PIN with the tries left, clears the pad and charges nothing", async () => {
		const before = (await mockClient.api.account.getBalance()).availableKobo;
		await toPin();
		await pin("1111");
		expect(await screen.findByText("Wrong PIN. 2 tries left.")).toBeTruthy();
		expect((await mockClient.api.account.getBalance()).availableKobo).toBe(
			before,
		);
		expect(screen.getByLabelText("0 of 4 digits entered")).toBeTruthy();
		await pin("1111");
		expect(await screen.findByText("Wrong PIN. 1 try left.")).toBeTruthy();
	});

	it("locks after three wrong PINs and disables the pad", async () => {
		await toPin();
		for (let i = 0; i < 3; i++) {
			await pin("1111");
			await waitFor(() =>
				expect(screen.queryByText(/Wrong PIN|Too many/)).toBeTruthy(),
			);
		}
		expect(
			await screen.findByText("Too many wrong PINs. Try again in 15 minutes."),
		).toBeTruthy();
		expect(btn("5").props.accessibilityState?.disabled).toBe(true);
	});

	it("never puts the PIN in a log", async () => {
		const logs = ["log", "info", "warn", "error", "debug"].map((m) =>
			jest.spyOn(console, m as "log").mockImplementation(() => undefined),
		);
		await toPin();
		await pin("7391");
		await screen.findByText(/Wrong PIN/);
		await pin("4829");
		await screen.findByText("Airtime sent");
		for (const spy of logs) {
			expect(JSON.stringify(spy.mock.calls)).not.toContain("7391");
			expect(JSON.stringify(spy.mock.calls)).not.toContain("4829");
			spy.mockRestore();
		}
	});
});

describe("Retry, pending and refusal", () => {
	it("reuses the key when the user approves again after a network error", async () => {
		const pay = jest.spyOn(mockClient.api.bills, "pay");
		await toPin();
		mockClient.controls.failNext = new ApiError("network");
		await pin("4829");
		expect(await screen.findByText(/No connection/)).toBeTruthy();
		expect(screen.getByText("Review payment")).toBeTruthy();
		await fireEvent.press(btn("Approve"));
		await screen.findByText("Enter your PIN");
		await pin("4829");
		await screen.findByText("Airtime sent");
		const keys = pay.mock.calls.map(
			(c) => (c[0] as PayBillRequest).idempotencyKey,
		);
		expect(keys).toHaveLength(2);
		expect(keys[0]).toBe(keys[1]);
		expect((await mockClient.api.account.getBalance()).availableKobo).toBe(
			24835075 - 100000,
		);
	});

	it("reuses the key when the same request comes back to Review after Decline", async () => {
		const pay = jest.spyOn(mockClient.api.bills, "pay");
		await toPin();
		mockClient.controls.failNext = new ApiError("network");
		await pin("4829");
		await screen.findByText(/No connection/);
		await fireEvent.press(btn("Decline"));
		await fireEvent.press(btn("Continue"));
		await screen.findByText("Review payment");
		await fireEvent.press(btn("Approve"));
		await screen.findByText("Enter your PIN");
		await pin("4829");
		await screen.findByText("Airtime sent");
		const keys = pay.mock.calls.map(
			(c) => (c[0] as PayBillRequest).idempotencyKey,
		);
		expect(keys).toHaveLength(2);
		expect(keys[0]).toBe(keys[1]);
	});

	it("uses a new key when the form was changed", async () => {
		const pay = jest.spyOn(mockClient.api.bills, "pay");
		await toReview();
		await fireEvent.press(btn("Decline"));
		await fireEvent.press(btn("₦500"));
		await fireEvent.press(btn("Continue"));
		await screen.findByText("Review payment");
		await fireEvent.press(btn("Approve"));
		await screen.findByText("Enter your PIN");
		mockClient.controls.failNext = new ApiError("network");
		await pin("4829");
		await screen.findByText(/No connection/);
		await fireEvent.press(btn("Decline"));
		await fireEvent.press(btn("₦200"));
		await fireEvent.press(btn("Continue"));
		await screen.findByText("Review payment");
		await fireEvent.press(btn("Approve"));
		await screen.findByText("Enter your PIN");
		await pin("4829");
		await screen.findByText("Airtime sent");
		const keys = pay.mock.calls.map(
			(c) => (c[0] as PayBillRequest).idempotencyKey,
		);
		expect(keys[0]).not.toBe(keys[1]);
	});

	it("sends only one payment even if the pad is hammered while it is in flight", async () => {
		let release: (v: unknown) => void = () => undefined;
		const real = mockClient.api.bills.pay;
		const pay = jest.fn(
			(r: PayBillRequest) =>
				new Promise((resolve) => {
					release = () => resolve(real(r));
				}),
		);
		mockClient.api.bills.pay = pay as never;
		await toPin();
		await pin("4829");
		await pin("4829");
		await pin("4829");
		expect(pay).toHaveBeenCalledTimes(1);
		await act(async () => {
			release(undefined);
		});
		expect(await screen.findByText("Airtime sent")).toBeTruthy();
	});

	it("shows Payment pending after a timeout, never Failed, and tells the user not to pay again", async () => {
		await toPin();
		mockClient.controls.timeoutNext = true;
		await pin("4829");
		expect(await screen.findByText("Payment pending")).toBeTruthy();
		expect(screen.getByText(/Please don’t pay again/)).toBeTruthy();
		expect(screen.queryByText(/failed/i)).toBeNull();
		await fireEvent.press(btn("View activity"));
		expect(mockRouter.replace).toHaveBeenCalledWith("/activity");
	});

	it("opens the pending transaction when the reply says pending", async () => {
		await toPin();
		mockClient.controls.pendingNext = true;
		await pin("4829");
		await waitFor(() =>
			expect(mockRouter.replace).toHaveBeenCalledWith(
				expect.stringMatching(/^\/transaction\/tx-\d+$/),
			),
		);
	});

	it("goes back to Review with the refusal when the API says it is over the balance", async () => {
		await toPin();
		mockClient.api.bills.pay = async () => {
			throw new ApiError("rejected", "That’s more than your balance.");
		};
		await pin("4829");
		expect(
			await screen.findByText(
				"That’s more than your balance. No money left your account.",
			),
		).toBeTruthy();
		expect(screen.getByText("Review payment")).toBeTruthy();
	});
});

describe("Result and receipt", () => {
	it("goes Home from the result", async () => {
		await toPin();
		await pin("4829");
		await screen.findByText("Airtime sent");
		await fireEvent.press(btn("Back to Home"));
		expect(mockRouter.replace).toHaveBeenCalledWith("/");
	});

	it("Android Back off a result goes Home", async () => {
		await toPin();
		await pin("4829");
		await screen.findByText("Airtime sent");
		await act(async () => {
			pressBack();
		});
		expect(mockRouter.replace).toHaveBeenCalledWith("/");
	});

	it("shares a plain receipt with the reference and no PIN", async () => {
		await toPin();
		await pin("4829");
		await screen.findByText("Airtime sent");
		await fireEvent.press(btn("Share receipt"));
		const { message } = shareSpy.mock.calls[0][0] as { message: string };
		expect(message).toContain("MTN airtime");
		expect(message).toContain("₦1,000.00");
		expect(message).toContain("0803 555 0142");
		expect(message).toMatch(/Reference SPK-\d{6}-[A-Z0-9]{6}/);
		expect(message).not.toContain("4829");
	});

	it("shows Data sent with the plan and how long it is valid", async () => {
		await open();
		await type("Phone number", "08035550142");
		await fireEvent.press(btn("Data"));
		await fireEvent.press(btn("Monthly"));
		await fireEvent.press(btn(/7GB, 30 days/));
		await fireEvent.press(btn("Continue"));
		await screen.findByText("Review payment");
		await fireEvent.press(btn("Approve"));
		await screen.findByText("Enter your PIN");
		await pin("4829");
		expect(await screen.findByText("Data sent")).toBeTruthy();
		expect(screen.getByText("7GB")).toBeTruthy();
		expect(screen.getByText("Valid for 30 days")).toBeTruthy();
	});

	it("adds the payment to Activity and lowers the balance", async () => {
		await toPin();
		await pin("4829");
		await screen.findByText("Airtime sent");
		const [first] = await mockClient.api.account.getActivity();
		expect(first?.name).toBe("MTN airtime");
		expect((await mockClient.api.account.getBalance()).availableKobo).toBe(
			24835075 - 100000,
		);
	});
});

describe("Frozen account", () => {
	it("keeps Continue off and says why, on Airtime and on Data", async () => {
		useSession.setState({
			...useSession.getInitialState(),
			status: "signed-in",
			profile: {
				firstName: "S",
				lastName: "S",
				phone: "0",
				accountState: "frozen",
			},
		});
		await open();
		await type("Phone number", "08035550142");
		await fireEvent.press(btn("₦1,000"));
		expect(btn("Continue").props.accessibilityState.disabled).toBe(true);
		expect(
			screen.getByText("Your account is frozen. Unfreeze it in Settings."),
		).toBeTruthy();
		await fireEvent.press(btn("Data"));
		await fireEvent.press(btn(/110MB/));
		expect(btn("Continue").props.accessibilityState.disabled).toBe(true);
		useSession.setState(useSession.getInitialState());
	});

	it("lets a payment go on when the account is active", async () => {
		useSession.setState({
			...useSession.getInitialState(),
			status: "signed-in",
			profile: {
				firstName: "S",
				lastName: "S",
				phone: "0",
				accountState: "active",
			},
		});
		await open();
		await type("Phone number", "08035550142");
		await fireEvent.press(btn("₦1,000"));
		expect(btn("Continue").props.accessibilityState.disabled).toBe(false);
		useSession.setState(useSession.getInitialState());
	});
});

describe("Airtime screen states", () => {
	it("shows placeholders while loading", async () => {
		mockClient = createMockApi({ delayMs: 200 });
		await renderThemed(<AirtimeScreen />);
		expect(screen.getByTestId("bills-loading")).toBeTruthy();
		await screen.findByLabelText("Phone number");
	});

	it("explains a catalog failure and loads again", async () => {
		mockClient.controls.failNext = new ApiError("network");
		await renderThemed(<AirtimeScreen />);
		expect(await screen.findByText(/No connection/)).toBeTruthy();
		await fireEvent.press(btn("Try again"));
		expect(await screen.findByLabelText("Phone number")).toBeTruthy();
	});

	it("goes back, or home when there is nowhere to go", async () => {
		await open();
		await fireEvent.press(btn("Back"));
		expect(mockRouter.back).toHaveBeenCalled();
		mockRouter.canGoBack.mockReturnValue(false);
		await fireEvent.press(btn("Back"));
		expect(mockRouter.replace).toHaveBeenCalledWith("/");
	});

	it("does not offer Report issue or a contacts button", async () => {
		await open();
		expect(screen.queryByText("Report issue")).toBeNull();
		expect(screen.queryByLabelText("Choose from contacts")).toBeNull();
	});
});
