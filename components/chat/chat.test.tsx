import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { Keyboard, Share } from "react-native";
import { ApiError } from "../../services/api";
import { createMockApi } from "../../services/api/mock";
import type { SendTransferRequest } from "../../services/api/types";
import { useSession } from "../../stores/session";
import { renderThemed, stubBackHandler } from "../ui/test-utils";
import { ChatScreen } from "./chat-screen";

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
	mockRouter.replace.mockClear();
});
afterEach(() => {
	back.restore();
	shareSpy.mockRestore();
});

const btn = (name: string | RegExp) => screen.getByRole("button", { name });
const say = async (text: string) => {
	await fireEvent.changeText(screen.getByLabelText("Message Spark"), text);
	await fireEvent.press(btn("Send message"));
};
async function pin(digits: string) {
	for (const d of digits) await fireEvent.press(btn(d));
}
async function toReview(text = "Send 20k to Bukola for the generator repair") {
	await renderThemed(<ChatScreen />);
	await say(text);
	await screen.findByText("Review payment");
}
async function toPin() {
	await toReview();
	await fireEvent.press(btn("Approve"));
	await screen.findByText("Enter your PIN");
}

describe("Chat start", () => {
	it("greets by first name with three prompts and the mic", async () => {
		await renderThemed(<ChatScreen />);
		expect(screen.getByText("Who are we paying, Satar?")).toBeTruthy();
		expect(
			screen.getByText(/Nothing leaves your account until you approve/),
		).toBeTruthy();
		for (const p of [
			"Send 20k to Bukola for the generator repair",
			"Buy me 1k MTN airtime",
			"Pay 10k for light, Ikeja Electric",
		]) {
			expect(btn(p)).toBeTruthy();
		}
		expect(btn("Speak")).toBeTruthy();
		expect(screen.queryByRole("button", { name: "Send message" })).toBeNull();
	});

	it("swaps the mic for a send button once there is text", async () => {
		await renderThemed(<ChatScreen />);
		await fireEvent.changeText(screen.getByLabelText("Message Spark"), "hi");
		expect(btn("Send message")).toBeTruthy();
		expect(screen.queryByRole("button", { name: "Speak" })).toBeNull();
		await fireEvent.changeText(screen.getByLabelText("Message Spark"), "  ");
		expect(btn("Speak")).toBeTruthy();
	});

	it("sends an example prompt as the message", async () => {
		await renderThemed(<ChatScreen />);
		await fireEvent.press(btn("Buy me 1k MTN airtime"));
		expect(await screen.findByText("Review payment")).toBeTruthy();
		expect(screen.getByText("Buy me 1k MTN airtime")).toBeTruthy();
	});
});

describe("Listening", () => {
	it("shows the sentence heard and sends it as a voice note", async () => {
		await renderThemed(<ChatScreen />);
		await fireEvent.press(btn("Speak"));
		expect(screen.getByText("Listening")).toBeTruthy();
		expect(
			await screen.findByText("Send 20k to Bukola for the generator repair"),
		).toBeTruthy();
		await fireEvent.press(btn("Send recording"));
		expect(await screen.findByText("Review payment")).toBeTruthy();
		expect(screen.getByText("Voice note")).toBeTruthy();
	});

	it("cannot send before the sentence has arrived", async () => {
		let arrive: (v: { text: string }) => void = () => undefined;
		mockClient.api.chat.transcribe = () =>
			new Promise((resolve) => {
				arrive = resolve;
			});
		await renderThemed(<ChatScreen />);
		await fireEvent.press(btn("Speak"));
		expect(btn("Send recording").props.accessibilityState.disabled).toBe(true);
		await act(async () => {
			arrive({ text: "Buy me 1k MTN airtime" });
		});
		expect(await screen.findByText("Buy me 1k MTN airtime")).toBeTruthy();
		expect(btn("Send recording").props.accessibilityState.disabled).toBe(false);
	});

	it("Cancel and Android Back both return to the start", async () => {
		await renderThemed(<ChatScreen />);
		await fireEvent.press(btn("Speak"));
		await fireEvent.press(btn("Cancel recording"));
		expect(screen.getByText("Who are we paying, Satar?")).toBeTruthy();
		await fireEvent.press(btn("Speak"));
		await act(async () => {
			back.press();
		});
		expect(screen.getByText("Who are we paying, Satar?")).toBeTruthy();
	});

	it("says what went wrong when the recording stand-in fails", async () => {
		mockClient.api.chat.transcribe = async () => {
			throw new ApiError("network");
		};
		await renderThemed(<ChatScreen />);
		await fireEvent.press(btn("Speak"));
		expect(await screen.findByText(/No connection/)).toBeTruthy();
		expect(screen.getByText("Who are we paying, Satar?")).toBeTruthy();
	});
});

describe("Questions and safety", () => {
	it("shows a question from the AI and keeps the box ready", async () => {
		await renderThemed(<ChatScreen />);
		await say("Pay Bukola");
		expect(
			await screen.findByText("How much should I send to Bukola?"),
		).toBeTruthy();
		expect(screen.getByLabelText("Message Spark")).toBeTruthy();
		await say("20k");
		expect(
			await screen.findByText("Who should I pay, and how much?"),
		).toBeTruthy();
	});

	it("does not send a message that looks like an account number, and keeps the text", async () => {
		const interpret = jest.spyOn(mockClient.api.chat, "interpret");
		await renderThemed(<ChatScreen />);
		await say("send 5k to 0123456789");
		expect(
			screen.getByText(
				"Don’t type account numbers or your PIN here. Use a name from your recents.",
			),
		).toBeTruthy();
		expect(interpret).not.toHaveBeenCalled();
		expect(screen.getByLabelText("Message Spark").props.value).toBe(
			"send 5k to 0123456789",
		);
	});

	it("clears the warning when typing again", async () => {
		await renderThemed(<ChatScreen />);
		await say("send 5k to 012 345 6789");
		await fireEvent.changeText(
			screen.getByLabelText("Message Spark"),
			"send 5k",
		);
		expect(screen.queryByText(/Don’t type account numbers/)).toBeNull();
	});

	it("says what happened and offers Try again when the AI cannot be reached", async () => {
		await renderThemed(<ChatScreen />);
		mockClient.controls.failNext = new ApiError("network");
		await say("Buy me 1k MTN airtime");
		expect(await screen.findByText(/No connection/)).toBeTruthy();
		await fireEvent.press(btn("Try again"));
		expect(await screen.findByText("Review payment")).toBeTruthy();
	});

	it("takes at most 200 characters", async () => {
		await renderThemed(<ChatScreen />);
		expect(screen.getByLabelText("Message Spark").props.maxLength).toBe(200);
	});

	it("only sends the sentence to the AI", async () => {
		const interpret = jest.spyOn(mockClient.api.chat, "interpret");
		await renderThemed(<ChatScreen />);
		await say("Buy me 1k MTN airtime");
		await screen.findByText("Review payment");
		expect(interpret).toHaveBeenCalledWith({ text: "Buy me 1k MTN airtime" });
	});
});

describe("Review card", () => {
	it("shows the numbers from the quote for a transfer", async () => {
		await toReview();
		expect(screen.getByText("₦20,000.00")).toBeTruthy();
		expect(screen.getByText("Bukola Salami")).toBeTruthy();
		expect(screen.getByText("GTBank, 014 277 8903")).toBeTruthy();
		expect(screen.getByText("BS")).toBeTruthy();
		expect(screen.getByText("Transfer fee")).toBeTruthy();
		expect(screen.getByText("₦10.00")).toBeTruthy();
		expect(screen.getByText("₦50.00")).toBeTruthy();
		expect(screen.getByText("₦20,060.00")).toBeTruthy();
		expect(screen.getByText("Check the details, then approve.")).toBeTruthy();
	});

	it("takes fee and total from the service, not from the screen", async () => {
		const real = mockClient.api.transfers.quote;
		mockClient.api.transfers.quote = async (r) => ({
			...(await real(r)),
			feeKobo: 7700,
			stampKobo: 0,
			totalKobo: r.amountKobo + 7700,
		});
		await toReview();
		expect(screen.getByText("₦77.00")).toBeTruthy();
		expect(screen.getByText("₦20,077.00")).toBeTruthy();
		expect(screen.getByText("Free")).toBeTruthy();
	});

	it("shows airtime and electricity with Free fees", async () => {
		await renderThemed(<ChatScreen />);
		await say("Buy me 1k MTN airtime");
		await screen.findByText("Review payment");
		expect(screen.getByText("MTN airtime")).toBeTruthy();
		expect(screen.getByText("0803 555 0142")).toBeTruthy();
		expect(screen.getByText("MTN")).toBeTruthy();
		expect(screen.getByText("Free")).toBeTruthy();
	});

	it("Edit puts the sentence back in the box and calls nothing", async () => {
		const pay = jest.spyOn(mockClient.api.transfers, "send");
		await toReview();
		await fireEvent.press(btn("Edit"));
		expect(screen.getByLabelText("Message Spark").props.value).toBe(
			"Send 20k to Bukola for the generator repair",
		);
		expect(screen.getByText("Who are we paying, Satar?")).toBeTruthy();
		expect(pay).not.toHaveBeenCalled();
	});

	it("leaves Android Back alone once Edit has returned to the start", async () => {
		await toReview();
		await fireEvent.press(btn("Edit"));
		let taken = true;
		await act(async () => {
			taken = back.press();
		});
		expect(taken).toBe(false);
	});

	it("Decline shows the Declined card and moves no money", async () => {
		const pay = jest.spyOn(mockClient.api.transfers, "send");
		await toReview();
		await fireEvent.press(btn("Decline"));
		expect(screen.getByText("Declined")).toBeTruthy();
		expect(screen.getByText("No money left your account.")).toBeTruthy();
		expect(screen.queryByText("Review payment")).toBeNull();
		expect(pay).not.toHaveBeenCalled();
		expect((await mockClient.api.account.getBalance()).availableKobo).toBe(
			24_835_075,
		);
	});

	it("says why when the account is frozen, and shows no card", async () => {
		await mockClient.api.account.freeze({ pin: "4829" });
		await renderThemed(<ChatScreen />);
		await say("Send 20k to Bukola");
		expect(
			await screen.findByText(
				"Your account is frozen. Unfreeze it in Settings to send money.",
			),
		).toBeTruthy();
		expect(screen.queryByText("Review payment")).toBeNull();
	});

	it("says why when the total is over the limit", async () => {
		await renderThemed(<ChatScreen />);
		await say("Send 190k to Bukola");
		expect(
			await screen.findByText(
				"That’s over your limit. You have ₦183,940 left today.",
			),
		).toBeTruthy();
		expect(screen.queryByText("Review payment")).toBeNull();
	});
});

describe("PIN and results", () => {
	it("opens the PIN sheet with the total and the name", async () => {
		await toPin();
		expect(screen.getByText("₦20,060.00 to Bukola Salami")).toBeTruthy();
	});

	it("pays once with the right PIN and shows Sent", async () => {
		const send = jest.spyOn(mockClient.api.transfers, "send");
		await toPin();
		await pin("4829");
		expect(await screen.findByText("Sent")).toBeTruthy();
		expect(send).toHaveBeenCalledTimes(1);
		const req = send.mock.calls[0]?.[0] as SendTransferRequest;
		expect(req).toMatchObject({
			bank: "GTBank",
			number: "0142778903",
			amountKobo: 2_000_000,
			note: "the generator repair",
			pin: "4829",
		});
		expect(req.idempotencyKey).toMatch(/^[0-9a-f-]{36}$/);
		expect(screen.getByText("to Bukola Salami")).toBeTruthy();
		expect(screen.getByText(/^SPK-/)).toBeTruthy();
		// The Sent card's own Total row is the quote's total, not the amount.
		expect(screen.getAllByText("₦20,060.00").length).toBeGreaterThan(0);
		expect(screen.getByText("Time")).toBeTruthy();
		expect((await mockClient.api.account.getBalance()).availableKobo).toBe(
			24_835_075 - 2_006_000,
		);
	});

	it("says Wrong PIN with the tries left and clears the pad", async () => {
		await toPin();
		await pin("1111");
		expect(await screen.findByText("Wrong PIN. 2 tries left.")).toBeTruthy();
		expect(screen.getByLabelText("0 of 4 digits entered")).toBeTruthy();
		expect((await mockClient.api.account.getBalance()).availableKobo).toBe(
			24_835_075,
		);
	});

	it("locks after three wrong PINs", async () => {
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

	it("shows Pending, never Failed, after a timeout, and tells the user not to send again", async () => {
		await toPin();
		mockClient.controls.timeoutNext = true;
		await pin("4829");
		expect(await screen.findByText("Pending")).toBeTruthy();
		expect(screen.getByText(/Please don’t send it again/)).toBeTruthy();
		expect(screen.queryByText(/failed/i)).toBeNull();
	});

	it("shows the Pending card inline when the service says pending, without leaving the chat", async () => {
		await toPin();
		mockClient.controls.pendingNext = true;
		await pin("4829");
		expect(await screen.findByText("Pending")).toBeTruthy();
		expect(mockRouter.replace).not.toHaveBeenCalled();
	});

	it("keeps one idempotency key for a retry after a network error", async () => {
		const send = jest.spyOn(mockClient.api.transfers, "send");
		await toPin();
		mockClient.controls.failNext = new ApiError("network");
		await pin("4829");
		expect(await screen.findByText(/No connection/)).toBeTruthy();
		await fireEvent.press(btn("Approve"));
		await screen.findByText("Enter your PIN");
		await pin("4829");
		await screen.findByText("Sent");
		const keys = send.mock.calls.map(
			(c) => (c[0] as SendTransferRequest).idempotencyKey,
		);
		expect(keys).toHaveLength(2);
		expect(keys[0]).toBe(keys[1]);
		expect((await mockClient.api.account.getBalance()).availableKobo).toBe(
			24_835_075 - 2_006_000,
		);
	});

	it("pays airtime through the bill call", async () => {
		const pay = jest.spyOn(mockClient.api.bills, "pay");
		await renderThemed(<ChatScreen />);
		await say("Buy me 1k MTN airtime");
		await screen.findByText("Review payment");
		await fireEvent.press(btn("Approve"));
		await screen.findByText("Enter your PIN");
		await pin("4829");
		expect(await screen.findByText("Sent")).toBeTruthy();
		expect(pay).toHaveBeenCalledTimes(1);
		expect(pay.mock.calls[0]?.[0]).toMatchObject({
			kind: "airtime",
			amountKobo: 100_000,
			phone: "08035550142",
		});
	});

	it("Android Back goes from the PIN to the review card and sends nothing", async () => {
		const send = jest.spyOn(mockClient.api.transfers, "send");
		await toPin();
		await act(async () => {
			back.press();
		});
		await waitFor(() =>
			expect(screen.queryByText("Enter your PIN")).toBeNull(),
		);
		expect(screen.getByText("Review payment")).toBeTruthy();
		expect(send).not.toHaveBeenCalled();
	});

	it("a new message after Sent starts a fresh payment with a new key", async () => {
		const send = jest.spyOn(mockClient.api.transfers, "send");
		await toPin();
		await pin("4829");
		await screen.findByText("Sent");
		await say("Send 20k to Bukola");
		await screen.findByText("Review payment");
		await fireEvent.press(btn("Approve"));
		await screen.findByText("Enter your PIN");
		await pin("4829");
		await waitFor(() => expect(send).toHaveBeenCalledTimes(2));
		const keys = send.mock.calls.map(
			(c) => (c[0] as SendTransferRequest).idempotencyKey,
		);
		expect(keys[0]).not.toBe(keys[1]);
	});

	it("shares a receipt with the bank, the reference and no PIN or full account number", async () => {
		await toPin();
		await pin("4829");
		await screen.findByText("Sent");
		await fireEvent.press(btn("Share receipt"));
		const { message } = shareSpy.mock.calls[0][0] as { message: string };
		expect(message).toContain("₦20,000.00 to Bukola Salami");
		expect(message).toContain("GTBank");
		expect(message).toMatch(/Reference SPK-/);
		expect(message).not.toContain("4829");
		expect(message).not.toContain("0142778903");
		expect(message).not.toContain("014 277 8903");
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
});

describe("Guards", () => {
	it("a new message while a payment is pending is refused with a notice", async () => {
		const interpret = jest.spyOn(mockClient.api.chat, "interpret");
		await toPin();
		mockClient.controls.timeoutNext = true;
		await pin("4829");
		await screen.findByText("Pending");
		await say("Buy me 1k MTN airtime");
		expect(screen.getByText(/still pending/)).toBeTruthy();
		expect(interpret).toHaveBeenCalledTimes(1);
		expect(screen.getByText("Pending")).toBeTruthy();
	});

	it("a late transcript after Cancel is ignored", async () => {
		let arrive: (v: { text: string }) => void = () => undefined;
		mockClient.api.chat.transcribe = () =>
			new Promise((resolve) => {
				arrive = resolve;
			});
		await renderThemed(<ChatScreen />);
		await fireEvent.press(btn("Speak"));
		await fireEvent.press(btn("Cancel recording"));
		await fireEvent.press(btn("Speak"));
		await act(async () => {
			arrive({ text: "Buy me 1k MTN airtime" });
		});
		expect(screen.getByText("Buy me 1k MTN airtime")).toBeTruthy();
	});

	it("the start text does not promise photos", async () => {
		await renderThemed(<ChatScreen />);
		expect(screen.queryByText(/photo/i)).toBeNull();
	});
});

describe("Keyboard", () => {
	it("hides the space for the tab bar while the keyboard is open", async () => {
		const handlers: Record<string, () => void> = {};
		const spy = jest
			.spyOn(Keyboard, "addListener")
			.mockImplementation((event, cb) => {
				handlers[event] = cb as () => void;
				return { remove: () => undefined } as never;
			});
		await renderThemed(<ChatScreen />);
		expect(screen.getByTestId("tab-space")).toBeTruthy();
		await act(async () => {
			handlers.keyboardDidShow?.();
		});
		expect(screen.queryByTestId("tab-space")).toBeNull();
		await act(async () => {
			handlers.keyboardDidHide?.();
		});
		expect(screen.getByTestId("tab-space")).toBeTruthy();
		spy.mockRestore();
	});
});
