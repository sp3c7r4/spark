import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { Share } from "react-native";
import { ApiError } from "../../services/api";
import { createMockApi } from "../../services/api/mock";
import type { SendTransferRequest } from "../../services/api/types";
import { useSession } from "../../stores/session";
import { renderThemed, stubBackHandler } from "../ui/test-utils";
import { SendScreen } from "./send-screen";

const mockRouter = {
	push: jest.fn(),
	replace: jest.fn(),
	back: jest.fn(),
	canGoBack: jest.fn(() => true),
};
jest.mock("expo-router", () => ({ useRouter: () => mockRouter }));

let mockClient = createMockApi({ delayMs: 0 });
jest.mock("../../services/api", () => ({
	...jest.requireActual("../../services/api"),
	getApi: () => mockClient.api,
}));

const profile = {
	firstName: "Satar",
	lastName: "Sarafa",
	phone: "08035550142",
	accountState: "active" as const,
};
let back: ReturnType<typeof stubBackHandler>;
let shareSpy: jest.SpyInstance;
beforeEach(() => {
	jest.useFakeTimers({
		advanceTimers: true,
		now: new Date(2026, 11, 25, 18, 30),
	});
	mockClient = createMockApi({ delayMs: 0 });
	back = stubBackHandler();
	shareSpy = jest
		.spyOn(Share, "share")
		.mockResolvedValue({ action: "sharedAction", activityType: undefined });
	useSession.setState({
		...useSession.getInitialState(),
		status: "signed-in",
		profile,
	});
	for (const fn of [mockRouter.push, mockRouter.replace, mockRouter.back])
		fn.mockClear();
	mockRouter.canGoBack.mockReturnValue(true);
});
afterEach(() => {
	back.restore();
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
	await renderThemed(<SendScreen />);
	await screen.findByLabelText("Account number");
}
async function pickBank(name: string) {
	await fireEvent.press(btn(/Choose a bank|Bank,/));
	await screen.findByLabelText("Search banks");
	await fireEvent.press(btn(name));
}
async function fillAdaeze(amount = "5000", note = "") {
	await open();
	await fireEvent.press(btn("Send to Adaeze Nwosu"));
	await screen.findByText("Adaeze Nwosu");
	await type("Amount", amount);
	if (note) await type("Description (optional)", note);
}
async function toConfirm(amount = "5000", note = "") {
	await fillAdaeze(amount, note);
	await fireEvent.press(btn("Continue"));
	await screen.findByText("Are you sure?");
}
async function toPin() {
	await toConfirm();
	await fireEvent.press(btn("Send money"));
	await screen.findByText("Enter your PIN");
}

describe("Send form", () => {
	it("shows the balance, four recent people and what is left today", async () => {
		await open();
		expect(screen.getByText("₦248,350.75")).toBeTruthy();
		for (const n of ["Bukola", "Adaeze", "Tunde", "Kelechi"])
			expect(screen.getByText(n)).toBeTruthy();
		expect(
			screen.getByText("You can send up to ₦183,940 more today."),
		).toBeTruthy();
		expect(screen.getByText("The account name will show here.")).toBeTruthy();
	});

	it("fills the number and the bank from a recent person and finds the name", async () => {
		await open();
		await fireEvent.press(btn("Send to Tunde Bakare"));
		expect(screen.getByLabelText("Account number").props.value).toBe(
			"208 551 9364",
		);
		expect(btn("Bank, UBA")).toBeTruthy();
		expect(await screen.findByText("Tunde Bakare")).toBeTruthy();
	});

	it("shows a placeholder while it looks the name up", async () => {
		await open();
		mockClient = createMockApi({ delayMs: 300 });
		await type("Account number", "1234567890");
		await pickBank("OPay");
		expect(screen.getByText("Finding the account name…")).toBeTruthy();
		expect(await screen.findByText("Samuel Etim")).toBeTruthy();
	});

	it("says it cannot find an unknown account and keeps Continue off", async () => {
		await open();
		await type("Account number", "1234560000");
		await pickBank("OPay");
		expect(
			await screen.findByText("We couldn’t find that account."),
		).toBeTruthy();
		await type("Amount", "5000");
		expect(off()).toBe(true);
	});

	it("says it is a connection problem, not a missing account, when the lookup fails", async () => {
		await open();
		mockClient.controls.failNext = new ApiError("network");
		await type("Account number", "1234567890");
		await pickBank("OPay");
		expect(await screen.findByText(/No connection/)).toBeTruthy();
		expect(screen.queryByText("We couldn’t find that account.")).toBeNull();
	});

	it("takes at most 7 digits for the amount and drops leading zeros", async () => {
		await open();
		await type("Amount", "0005000");
		expect(screen.getByLabelText("Amount").props.value).toBe("₦5,000");
		await type("Amount", "123456789");
		expect(screen.getByLabelText("Amount").props.value).toBe("₦1,234,567");
		await type("Amount", "0");
		expect(screen.getByLabelText("Amount").props.value).toBe("");
	});

	it("drops the answer for an older number", async () => {
		await open();
		const real = mockClient.api.transfers.lookupAccount;
		let calls = 0;
		let finish: () => void = () => undefined;
		mockClient.api.transfers.lookupAccount = (t) => {
			calls += 1;
			if (calls === 1)
				return new Promise((r) => {
					finish = () => r({ name: "Old Person" });
				});
			return real(t);
		};
		await type("Account number", "1234567890");
		await pickBank("OPay");
		await type("Account number", "1234567891");
		expect(await screen.findByText("Samuel Etim")).toBeTruthy();
		await act(async () => {
			finish();
		});
		expect(screen.queryByText("Old Person")).toBeNull();
	});

	it("does not look anything up before there are 10 digits and a bank", async () => {
		const lookup = jest.spyOn(mockClient.api.transfers, "lookupAccount");
		await open();
		await type("Account number", "123456789");
		await pickBank("OPay");
		expect(lookup).not.toHaveBeenCalled();
		expect(screen.getByText("The account name will show here.")).toBeTruthy();
		await type("Account number", "1234567890");
		await screen.findByText("Samuel Etim");
		expect(lookup).toHaveBeenCalledTimes(1);
	});

	it("takes the description up to 40 characters", async () => {
		await open();
		expect(
			screen.getByLabelText("Description (optional)").props.maxLength,
		).toBe(40);
	});

	it("keeps Continue off until the name is found and the amount is good", async () => {
		await open();
		expect(off()).toBe(true);
		await type("Amount", "5000");
		expect(off()).toBe(true);
		await fireEvent.press(btn("Send to Adaeze Nwosu"));
		await screen.findByText("Adaeze Nwosu");
		expect(off()).toBe(false);
	});

	it("shows the right hint for each limit", async () => {
		await open();
		await type("Amount", "20");
		expect(screen.getByText("The least you can send is ₦50.")).toBeTruthy();
		await type("Amount", "200000");
		expect(
			screen.getByText("That’s over your limit. You have ₦183,940 left today."),
		).toBeTruthy();
	});

	it("shows the balance hint when the limit is higher than the balance", async () => {
		await mockClient.api.limits.set({ dailyKobo: 500_000_000, pin: "4829" });
		await open();
		await type("Amount", "1000000");
		expect(screen.getByText("That’s more than your balance.")).toBeTruthy();
	});

	it("takes the left-today figure from the API", async () => {
		await mockClient.api.limits.set({ dailyKobo: 5_000_000, pin: "4829" });
		await open();
		expect(
			screen.getByText("You can send up to ₦33,940 more today."),
		).toBeTruthy();
	});
});

describe("Bank list", () => {
	it("filters by what is typed, ignoring case", async () => {
		await open();
		await fireEvent.press(btn("Choose a bank"));
		await screen.findByLabelText("Search banks");
		await fireEvent.changeText(screen.getByLabelText("Search banks"), "GT");
		expect(screen.getByText("GTBank")).toBeTruthy();
		expect(screen.queryByText("Kuda")).toBeNull();
	});

	it("says so when nothing matches", async () => {
		await open();
		await fireEvent.press(btn("Choose a bank"));
		await screen.findByLabelText("Search banks");
		await fireEvent.changeText(screen.getByLabelText("Search banks"), "zzzz");
		expect(
			screen.getByText("No bank matches that. Check the spelling."),
		).toBeTruthy();
	});

	it("closes and sets the bank when one is chosen", async () => {
		await open();
		await pickBank("Kuda");
		expect(btn("Bank, Kuda")).toBeTruthy();
		expect(screen.queryByLabelText("Search banks")).toBeNull();
	});
});

describe("Confirm", () => {
	it("says who and how much, with the fee and stamp duty from the quote", async () => {
		const real = mockClient.api.transfers.quote;
		mockClient.api.transfers.quote = async (r) => ({
			...(await real(r)),
			feeKobo: 1000,
			stampKobo: 5000,
			totalKobo: r.amountKobo + 6000,
		});
		await toConfirm("5000", "School fees");
		expect(
			screen.getByText(
				"You’re about to send ₦5,000 to Adaeze Nwosu, GTBank, 022 836 5147.",
			),
		).toBeTruthy();
		expect(screen.getByText("Description: School fees")).toBeTruthy();
		expect(screen.getByText("₦60.00")).toBeTruthy();
		expect(screen.getByText("AN")).toBeTruthy();
	});

	it("says Free when there is no fee and no stamp duty", async () => {
		await toConfirm("5000");
		expect(screen.getByText("Free")).toBeTruthy();
		expect(screen.queryByText(/Description:/)).toBeNull();
	});

	it("Cancel goes back to the form with the values kept", async () => {
		await toConfirm("5000", "Lunch");
		await fireEvent.press(btn("Cancel"));
		expect(screen.getByLabelText("Amount").props.value).toBe("₦5,000");
		expect(screen.getByLabelText("Description (optional)").props.value).toBe(
			"Lunch",
		);
		expect(screen.getByLabelText("Account number").props.value).toBe(
			"022 836 5147",
		);
	});

	it("says so under Continue when the quote fails, and does not leave the form", async () => {
		await fillAdaeze();
		mockClient.controls.failNext = new ApiError("network");
		await fireEvent.press(btn("Continue"));
		expect(await screen.findByText(/No connection/)).toBeTruthy();
		expect(screen.queryByText("Are you sure?")).toBeNull();
	});
});

describe("PIN and result", () => {
	it("pays once and shows Sent", async () => {
		const send = jest.spyOn(mockClient.api.transfers, "send");
		await toPin();
		expect(screen.getByText("₦5,000.00 to Adaeze Nwosu")).toBeTruthy();
		await pin("4829");
		expect(await screen.findByText("Sent")).toBeTruthy();
		expect(screen.getByText("₦5,000 went to Adaeze Nwosu.")).toBeTruthy();
		expect(send).toHaveBeenCalledTimes(1);
		const req = send.mock.calls[0]?.[0] as SendTransferRequest;
		expect(req).toMatchObject({
			bank: "GTBank",
			number: "0228365147",
			amountKobo: 500_000,
			pin: "4829",
		});
		expect(req.idempotencyKey).toBeTruthy();
		expect(Object.keys(req).sort()).toEqual([
			"amountKobo",
			"bank",
			"idempotencyKey",
			"number",
			"pin",
		]);
	});

	it("sends the description when there is one", async () => {
		const send = jest.spyOn(mockClient.api.transfers, "send");
		await toConfirm("5000", "School fees");
		await fireEvent.press(btn("Send money"));
		await screen.findByText("Enter your PIN");
		await pin("4829");
		await screen.findByText("Sent");
		const [call] = send.mock.calls;
		expect(call).toBeTruthy();
		expect((call[0] as SendTransferRequest).note).toBe("School fees");
	});

	it("says Wrong PIN with the tries left and charges nothing", async () => {
		await toPin();
		await pin("1111");
		expect(await screen.findByText("Wrong PIN. 2 tries left.")).toBeTruthy();
		expect((await mockClient.api.account.getBalance()).availableKobo).toBe(
			24835075,
		);
		expect(screen.getByLabelText("0 of 4 digits entered")).toBeTruthy();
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
		const send = jest.spyOn(mockClient.api.transfers, "send");
		await toPin();
		mockClient.controls.failNext = new ApiError("network");
		await pin("4829");
		expect(await screen.findByText(/No connection/)).toBeTruthy();
		expect(screen.getByText("Are you sure?")).toBeTruthy();
		await fireEvent.press(btn("Send money"));
		await screen.findByText("Enter your PIN");
		await pin("4829");
		await screen.findByText("Sent");
		const keys = send.mock.calls.map(
			(c) => (c[0] as SendTransferRequest).idempotencyKey,
		);
		expect(keys).toHaveLength(2);
		expect(keys[0]).toBe(keys[1]);
		expect((await mockClient.api.account.getBalance()).availableKobo).toBe(
			24835075 - 500_000,
		);
	});

	it("sends only one payment when the pad is hammered", async () => {
		const real = mockClient.api.transfers.send;
		let release: () => void = () => undefined;
		const send = jest.fn(
			(r: SendTransferRequest) =>
				new Promise((resolve) => {
					release = () => resolve(real(r));
				}),
		);
		mockClient.api.transfers.send = send as never;
		await toPin();
		await pin("4829");
		await pin("4829");
		expect(send).toHaveBeenCalledTimes(1);
		await act(async () => {
			release();
			await new Promise((r) => setTimeout(r, 20));
		});
		expect(await screen.findByText("Sent")).toBeTruthy();
	});

	it("shows Payment pending after a timeout and never Failed", async () => {
		await toPin();
		mockClient.controls.timeoutNext = true;
		await pin("4829");
		expect(await screen.findByText("Payment pending")).toBeTruthy();
		expect(screen.getByText(/Please don’t pay again/)).toBeTruthy();
		expect(screen.queryByText(/failed/i)).toBeNull();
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

	it("goes back to the confirm screen with a refusal", async () => {
		await toPin();
		mockClient.api.transfers.send = async () => {
			throw new ApiError(
				"rejected",
				"That’s over your limit. You have ₦1.00 left today.",
			);
		};
		await pin("4829");
		expect(
			await screen.findByText(
				"That’s over your limit. You have ₦1.00 left today. No money left your account.",
			),
		).toBeTruthy();
		expect(screen.getByText("Are you sure?")).toBeTruthy();
	});

	it("Android Back goes PIN to confirm to the form and sends nothing", async () => {
		const send = jest.spyOn(mockClient.api.transfers, "send");
		await toPin();
		await act(async () => {
			back.press();
		});
		expect(await screen.findByText("Are you sure?")).toBeTruthy();
		await act(async () => {
			back.press();
		});
		await waitFor(() => expect(screen.queryByText("Are you sure?")).toBeNull());
		expect(send).not.toHaveBeenCalled();
	});

	it("never logs the PIN", async () => {
		const logs = ["log", "info", "warn", "error", "debug"].map((m) =>
			jest.spyOn(console, m as "log").mockImplementation(() => undefined),
		);
		await toPin();
		await pin("7391");
		await screen.findByText(/Wrong PIN/);
		await pin("4829");
		await screen.findByText("Sent");
		for (const spy of logs) {
			expect(JSON.stringify(spy.mock.calls)).not.toContain("7391");
			expect(JSON.stringify(spy.mock.calls)).not.toContain("4829");
			spy.mockRestore();
		}
	});

	it("shows the PIN sheet total from the quote", async () => {
		const real = mockClient.api.transfers.quote;
		mockClient.api.transfers.quote = async (r) => ({
			...(await real(r)),
			feeKobo: 1000,
			totalKobo: r.amountKobo + 1000,
		});
		await toPin();
		expect(screen.getByText("₦5,010.00 to Adaeze Nwosu")).toBeTruthy();
	});

	it("shares a receipt with the recipient and the reference, and no PIN", async () => {
		await toPin();
		await pin("4829");
		await screen.findByText("Sent");
		await fireEvent.press(btn("Share receipt"));
		const { message } = shareSpy.mock.calls[0][0] as { message: string };
		expect(message).toContain("₦5,000 to Adaeze Nwosu");
		expect(message).toContain("GTBank");
		expect(message).toMatch(/Reference SPK-\d{6}-[A-Z0-9]{6}/);
		expect(message).not.toContain("4829");
		expect(message).not.toContain("0228365147");
	});

	it("goes Home from the result, and Android Back does too", async () => {
		await toPin();
		await pin("4829");
		await screen.findByText("Sent");
		await fireEvent.press(btn("Back to Home"));
		expect(mockRouter.replace).toHaveBeenCalledWith("/");
		mockRouter.replace.mockClear();
		await act(async () => {
			back.press();
		});
		expect(mockRouter.replace).toHaveBeenCalledWith("/");
	});

	it("adds the payment to Activity and counts it against the limit", async () => {
		await toPin();
		await pin("4829");
		await screen.findByText("Sent");
		const [first] = await mockClient.api.account.getActivity();
		expect(first).toMatchObject({ name: "Adaeze Nwosu", amountKobo: -500_000 });
		expect((await mockClient.api.limits.get()).usedTodayKobo).toBe(
			1_606_000 + 500_000,
		);
	});
});

describe("Frozen account", () => {
	it("keeps Continue off and says why", async () => {
		useSession.setState({ profile: { ...profile, accountState: "frozen" } });
		await fillAdaeze();
		expect(off()).toBe(true);
		expect(
			screen.getByText("Your account is frozen. Unfreeze it in Settings."),
		).toBeTruthy();
	});
});

describe("Send states", () => {
	it("shows placeholders while loading", async () => {
		mockClient = createMockApi({ delayMs: 200 });
		await renderThemed(<SendScreen />);
		expect(screen.getByTestId("send-loading")).toBeTruthy();
		await screen.findByLabelText("Account number");
	});

	it("explains a failure and loads again", async () => {
		mockClient.controls.failNext = new ApiError("timeout");
		await renderThemed(<SendScreen />);
		expect(await screen.findByText(/taking longer than expected/)).toBeTruthy();
		await fireEvent.press(btn("Try again"));
		expect(await screen.findByLabelText("Account number")).toBeTruthy();
	});

	it("goes back, or home when there is nowhere to go", async () => {
		await open();
		await fireEvent.press(btn("Back"));
		expect(mockRouter.back).toHaveBeenCalled();
		mockRouter.canGoBack.mockReturnValue(false);
		await fireEvent.press(btn("Back"));
		expect(mockRouter.replace).toHaveBeenCalledWith("/");
	});
});
