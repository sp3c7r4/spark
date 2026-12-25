import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import * as Clipboard from "expo-clipboard";
import { BackHandler, Share } from "react-native";
import { ApiError } from "../../services/api";
import { createMockApi } from "../../services/api/mock";
import type { PayBillRequest } from "../../services/api/types";
import { useSession } from "../../stores/session";
import { renderThemed } from "../ui/test-utils";
import { ElectricityScreen } from "./electricity-screen";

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

/* @info - The test runtime has no hardware back button, so the handlers the screen registers are kept here and run by hand, the latest first. */
let backHandlers: (() => boolean | null | undefined)[] = [];
const pressBack = () => {
	for (const h of [...backHandlers].reverse()) if (h()) return;
};
let backSpy: jest.SpyInstance;
let shareSpy: jest.SpyInstance;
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
	(Clipboard.setStringAsync as jest.Mock).mockReset().mockResolvedValue(true);
	shareSpy = jest
		.spyOn(Share, "share")
		.mockResolvedValue({ action: "sharedAction", activityType: undefined });
	for (const fn of [mockRouter.push, mockRouter.replace, mockRouter.back])
		fn.mockClear();
});
afterEach(() => {
	backSpy.mockRestore();
	shareSpy.mockRestore();
	jest.useRealTimers();
});

const btn = (name: string | RegExp) => screen.getByRole("button", { name });
const type = (label: string, text: string) =>
	fireEvent.changeText(screen.getByLabelText(label), text);
const off = () => btn("Continue").props.accessibilityState.disabled as boolean;
async function pin(digits: string) {
	for (const d of digits) await fireEvent.press(btn(d));
}
async function open() {
	await renderThemed(<ElectricityScreen />);
	await screen.findByLabelText("Meter number");
}
async function fill(number = "45120098773") {
	await open();
	await type("Meter number", number);
	await screen.findByText(/Satar Sarafa/);
	await fireEvent.press(btn("₦10,000"));
}
async function toPin() {
	await fill();
	await fireEvent.press(btn("Continue"));
	await screen.findByText("Review payment");
	await fireEvent.press(btn("Approve"));
	await screen.findByText("Enter your PIN");
}

describe("Electricity form", () => {
	it("lists the providers from the API and starts on Ikeja", async () => {
		await open();
		expect(btn("Ikeja").props.accessibilityState.selected).toBe(true);
		for (const p of [
			"Eko",
			"Ibadan",
			"Port Harcourt",
			"Kaduna",
			"Abuja",
			"Yola",
		]) {
			expect(btn(p)).toBeTruthy();
		}
		await fireEvent.press(btn("Eko"));
		expect(btn("Eko").props.accessibilityState.selected).toBe(true);
		expect(btn("Ikeja").props.accessibilityState.selected).toBe(false);
	});

	it("shows the hint, then the customer once the number is complete", async () => {
		await open();
		expect(
			screen.getByText("We’ll show the customer’s name to confirm."),
		).toBeTruthy();
		await type("Meter number", "4512009877");
		expect(screen.queryByText(/Satar Sarafa/)).toBeNull();
		await type("Meter number", "45120098773");
		expect(await screen.findByText(/Satar Sarafa/)).toBeTruthy();
		expect(screen.getByText(/Ikeja, Lagos/)).toBeTruthy();
	});

	it("groups the meter number in fours", async () => {
		await open();
		await type("Meter number", "45120098773");
		expect(screen.getByLabelText("Meter number").props.value).toBe(
			"4512 0098 773",
		);
	});

	it("says it cannot find an unknown meter and keeps Continue off", async () => {
		await open();
		await type("Meter number", "00001234567");
		expect(
			await screen.findByText("We couldn’t find that meter."),
		).toBeTruthy();
		await fireEvent.press(btn("₦10,000"));
		expect(off()).toBe(true);
	});

	it("switches to a 10 digit account number for Postpaid", async () => {
		await open();
		await type("Meter number", "4512009877");
		await fireEvent.press(btn("Postpaid"));
		expect(screen.getByLabelText("Account number").props.value).toBe("");
		await type("Account number", "4512009877");
		expect(await screen.findByText(/Satar Sarafa/)).toBeTruthy();
		await type("Account number", "45120098773");
		expect(screen.getByLabelText("Account number").props.value).toBe(
			"4512 0098 77",
		);
	});

	it("shows another customer's number only after the lookup, and drops an old lookup", async () => {
		await open();
		const real = mockClient.api.bills.lookupCustomer;
		let finishFirst: () => void = () => undefined;
		let calls = 0;
		mockClient.api.bills.lookupCustomer = (r) => {
			calls += 1;
			if (calls === 1) {
				return new Promise((resolve) => {
					finishFirst = () =>
						resolve({ name: "Someone Else", area: "Old Town" });
				});
			}
			return real(r);
		};
		await type("Meter number", "45120098773");
		await fireEvent.press(btn("Eko"));
		expect(await screen.findByText(/Satar Sarafa/)).toBeTruthy();
		await act(async () => {
			finishFirst();
		});
		expect(screen.queryByText(/Someone Else/)).toBeNull();
		expect(screen.getByText(/Satar Sarafa/)).toBeTruthy();
	});

	it("needs a found customer, the minimum and the balance before Continue", async () => {
		await open();
		await fireEvent.press(btn("₦10,000"));
		expect(off()).toBe(true);
		await type("Meter number", "45120098773");
		await screen.findByText(/Satar Sarafa/);
		expect(off()).toBe(false);
		await type("Amount", "500");
		expect(screen.getByText("The least you can buy is ₦1,000.")).toBeTruthy();
		expect(off()).toBe(true);
		await type("Amount", "9999999");
		expect(screen.getByText("That’s more than your balance.")).toBeTruthy();
		expect(off()).toBe(true);
	});

	it("shows the balance as a hint", async () => {
		await open();
		expect(screen.getByText("Balance ₦248,350.75")).toBeTruthy();
	});
});

describe("Electricity payment", () => {
	it("reviews, takes the PIN, pays once and shows the token", async () => {
		const pay = jest.spyOn(mockClient.api.bills, "pay");
		await toPin();
		await pin("4829");
		expect(await screen.findByText("Payment successful")).toBeTruthy();
		expect(pay).toHaveBeenCalledTimes(1);
		expect(pay.mock.calls[0]?.[0]).toMatchObject({
			kind: "electricity",
			provider: "ikeja",
			meterType: "prepaid",
			number: "45120098773",
			amountKobo: 1_000_000,
		});
		expect(screen.getByText("Your token")).toBeTruthy();
		expect(screen.getByText("44.4 kWh")).toBeTruthy();
		// Once in the sentence and once in the Meter row.
		expect(screen.getAllByText("4512 0098 773")).toHaveLength(2);
		expect(screen.getByText(/Enter this token on your meter/)).toBeTruthy();
	});

	it("shows the review from the quote and the provider logo name", async () => {
		await fill();
		await fireEvent.press(btn("Continue"));
		await screen.findByText("Review payment");
		expect(screen.getByText("Ikeja electricity")).toBeTruthy();
		expect(screen.getByText("4512 0098 773")).toBeTruthy();
		// The big total, the Amount row and the Total row.
		expect(screen.getAllByText("₦10,000.00")).toHaveLength(3);
	});

	it("copies the token without spaces and says Copied", async () => {
		await toPin();
		await pin("4829");
		await screen.findByText("Your token");
		await fireEvent.press(btn("Copy token"));
		const copied = (Clipboard.setStringAsync as jest.Mock).mock.calls[0]?.[0];
		expect(copied).toMatch(/^\d{20}$/);
		expect(await screen.findByRole("button", { name: "Copied" })).toBeTruthy();
		await act(async () => {
			jest.advanceTimersByTime(2000);
		});
		expect(btn("Copy token")).toBeTruthy();
	});

	it("does not claim it copied when the clipboard refuses", async () => {
		(Clipboard.setStringAsync as jest.Mock).mockRejectedValue(new Error("no"));
		await toPin();
		await pin("4829");
		await screen.findByText("Your token");
		await fireEvent.press(btn("Copy token"));
		await waitFor(() => expect(Clipboard.setStringAsync).toHaveBeenCalled());
		await act(async () => {});
		expect(screen.queryByRole("button", { name: "Copied" })).toBeNull();
	});

	it("keeps the token out of the shared receipt and the logs", async () => {
		const logs = ["log", "info", "warn", "error", "debug"].map((m) =>
			jest.spyOn(console, m as "log").mockImplementation(() => undefined),
		);
		await toPin();
		await pin("4829");
		await screen.findByText("Your token");
		const token = (await mockClient.api.account.getActivity())[0];
		const detail = await mockClient.api.account.getTransaction(token?.id ?? "");
		const raw =
			detail.ids.find((r) => r.label === "Meter token")?.copyValue ?? "";
		expect(raw).toMatch(/^\d{20}$/);
		await fireEvent.press(btn("Share receipt"));
		const { message } = shareSpy.mock.calls[0][0] as { message: string };
		expect(message).toContain("Ikeja electricity");
		expect(message).toContain("₦10,000.00");
		expect(message).toMatch(/Reference SPK-/);
		expect(message).not.toContain(raw);
		expect(message).not.toContain(raw.slice(0, 4));
		expect(message).not.toContain("4829");
		for (const spy of logs) {
			expect(JSON.stringify(spy.mock.calls)).not.toContain(raw);
			expect(JSON.stringify(spy.mock.calls)).not.toContain("4829");
			spy.mockRestore();
		}
	});

	it("shows no token card for a postpaid payment", async () => {
		await open();
		await fireEvent.press(btn("Postpaid"));
		await type("Account number", "4512009877");
		await screen.findByText(/Satar Sarafa/);
		await fireEvent.press(btn("₦5,000"));
		await fireEvent.press(btn("Continue"));
		await screen.findByText("Review payment");
		await fireEvent.press(btn("Approve"));
		await screen.findByText("Enter your PIN");
		await pin("4829");
		expect(await screen.findByText("Payment successful")).toBeTruthy();
		expect(screen.queryByText("Your token")).toBeNull();
		expect(screen.queryByText(/Enter this token/)).toBeNull();
		expect(screen.queryByRole("button", { name: "Copy token" })).toBeNull();
	});

	it("refuses a wrong PIN and charges nothing", async () => {
		await toPin();
		await pin("1111");
		expect(await screen.findByText("Wrong PIN. 2 tries left.")).toBeTruthy();
		expect((await mockClient.api.account.getBalance()).availableKobo).toBe(
			24835075,
		);
	});

	it("shows Payment pending on a timeout, with the money possibly gone", async () => {
		await toPin();
		mockClient.controls.timeoutNext = true;
		await pin("4829");
		expect(await screen.findByText("Payment pending")).toBeTruthy();
		expect(screen.queryByText(/failed/i)).toBeNull();
		expect(screen.queryByText("Your token")).toBeNull();
	});

	it("goes Done to Home", async () => {
		await toPin();
		await pin("4829");
		await screen.findByText("Your token");
		await fireEvent.press(btn("Done"));
		expect(mockRouter.replace).toHaveBeenCalledWith("/");
	});

	it("adds an Activity item with the token to copy later", async () => {
		await toPin();
		await pin("4829");
		await screen.findByText("Your token");
		const [first] = await mockClient.api.account.getActivity();
		expect(first).toMatchObject({
			name: "Ikeja Electric",
			amountKobo: -1_000_000,
		});
	});
});

describe("Electricity takes everything from the API", () => {
	it("uses the catalog for the minimum, the quick amounts and the providers", async () => {
		const real = await mockClient.api.bills.catalog();
		mockClient.api.bills.catalog = async () => ({
			...real,
			electricity: {
				minKobo: 300000,
				quickKobo: [400000],
				providers: [
					{ id: "ikeja", name: "Ikeja" },
					{ id: "jos", name: "Jos" },
				],
			},
		});
		await open();
		expect(btn("₦4,000")).toBeTruthy();
		expect(screen.queryByRole("button", { name: "₦10,000" })).toBeNull();
		expect(screen.queryByRole("button", { name: "Eko" })).toBeNull();
		expect(btn("Jos")).toBeTruthy();
		await type("Amount", "2000");
		expect(screen.getByText("The least you can buy is ₦3,000.")).toBeTruthy();
	});

	it("shows the quote's total on the PIN sheet", async () => {
		const real = mockClient.api.bills.quote;
		mockClient.api.bills.quote = async (r) => ({
			...(await real(r)),
			feeKobo: 10000,
			totalKobo: 1_010_000,
		});
		await toPin();
		expect(screen.getByText("₦10,100.00 for Ikeja electricity")).toBeTruthy();
	});
});

describe("Electricity flow rules", () => {
	it("Decline keeps the form", async () => {
		await fill();
		await fireEvent.press(btn("Continue"));
		await screen.findByText("Review payment");
		await fireEvent.press(btn("Decline"));
		expect(screen.queryByText("Review payment")).toBeNull();
		expect(screen.getByLabelText("Meter number").props.value).toBe(
			"4512 0098 773",
		);
		expect(screen.getByLabelText("Amount").props.value).toBe("₦10,000");
	});

	it("says so under Continue when the quote fails", async () => {
		await fill();
		mockClient.controls.failNext = new ApiError("network");
		await fireEvent.press(btn("Continue"));
		expect(await screen.findByText(/No connection/)).toBeTruthy();
		expect(screen.queryByText("Review payment")).toBeNull();
	});

	it("Android Back goes PIN to Review to the form and sends nothing", async () => {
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

	it("reuses the key when approving again after a network error", async () => {
		const pay = jest.spyOn(mockClient.api.bills, "pay");
		await toPin();
		mockClient.controls.failNext = new ApiError("network");
		await pin("4829");
		await screen.findByText(/No connection/);
		await fireEvent.press(btn("Approve"));
		await screen.findByText("Enter your PIN");
		await pin("4829");
		await screen.findByText("Payment successful");
		const keys = pay.mock.calls.map(
			(c) => (c[0] as PayBillRequest).idempotencyKey,
		);
		expect(keys).toHaveLength(2);
		expect(keys[0]).toBe(keys[1]);
		expect((await mockClient.api.account.getBalance()).availableKobo).toBe(
			24835075 - 1_000_000,
		);
	});

	it("goes back to Review with the refusal when it is over the balance", async () => {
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

	it("sends View activity from the pending view to Activity", async () => {
		await toPin();
		mockClient.controls.timeoutNext = true;
		await pin("4829");
		await screen.findByText("Payment pending");
		expect(screen.getByText(/Please don’t pay again/)).toBeTruthy();
		await fireEvent.press(btn("View activity"));
		expect(mockRouter.replace).toHaveBeenCalledWith("/activity");
	});

	it("Android Back off a result goes Home", async () => {
		await toPin();
		await pin("4829");
		await screen.findByText("Your token");
		await act(async () => {
			pressBack();
		});
		expect(mockRouter.replace).toHaveBeenCalledWith("/");
	});
});

describe("Frozen account", () => {
	it("keeps Continue off and says why", async () => {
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
		await fill();
		expect(off()).toBe(true);
		expect(
			screen.getByText("Your account is frozen. Unfreeze it in Settings."),
		).toBeTruthy();
		useSession.setState(useSession.getInitialState());
	});
});

describe("Electricity states", () => {
	it("shows placeholders while loading", async () => {
		mockClient = createMockApi({ delayMs: 200 });
		await renderThemed(<ElectricityScreen />);
		expect(screen.getByTestId("bills-loading")).toBeTruthy();
		await screen.findByLabelText("Meter number");
	});

	it("explains a catalog failure and loads again", async () => {
		mockClient.controls.failNext = new ApiError("timeout");
		await renderThemed(<ElectricityScreen />);
		expect(await screen.findByText(/taking longer than expected/)).toBeTruthy();
		await fireEvent.press(btn("Try again"));
		expect(await screen.findByLabelText("Meter number")).toBeTruthy();
	});

	it("shows a lookup failure that is not 'not found' in plain words", async () => {
		await open();
		mockClient.controls.failNext = new ApiError("network");
		await type("Meter number", "45120098773");
		expect(await screen.findByText(/No connection/)).toBeTruthy();
		expect(off()).toBe(true);
	});

	it("passes only a typed PayBillRequest to the API", async () => {
		const pay = jest.spyOn(mockClient.api.bills, "pay");
		await toPin();
		await pin("4829");
		await screen.findByText("Payment successful");
		const req = pay.mock.calls[0]?.[0] as PayBillRequest;
		expect(Object.keys(req).sort()).toEqual(
			[
				"amountKobo",
				"idempotencyKey",
				"kind",
				"meterType",
				"number",
				"pin",
				"provider",
			].sort(),
		);
	});
});
