import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import * as Clipboard from "expo-clipboard";
import { Share } from "react-native";
import { ApiError } from "../../services/api";
import { createMockApi } from "../../services/api/mock";
import { renderThemed } from "../ui/test-utils";
import { ReceiveScreen } from "./receive-screen";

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
beforeEach(() => {
	jest.useFakeTimers({ advanceTimers: true });
	mockClient = createMockApi({ delayMs: 0 });
	(Clipboard.setStringAsync as jest.Mock).mockReset().mockResolvedValue(true);
	shareSpy = jest
		.spyOn(Share, "share")
		.mockResolvedValue({ action: "sharedAction", activityType: undefined });
	for (const fn of [mockRouter.push, mockRouter.replace, mockRouter.back])
		fn.mockClear();
	mockRouter.canGoBack.mockReturnValue(true);
});
afterEach(() => {
	shareSpy.mockRestore();
	jest.useRealTimers();
});

const btn = (name: string | RegExp) => screen.getByRole("button", { name });
async function open() {
	await renderThemed(<ReceiveScreen />);
	await screen.findByLabelText("Account details");
}

describe("Receive", () => {
	it("shows the account number one digit at a time, the bank and the name", async () => {
		await open();
		expect(screen.getByText("Receive money")).toBeTruthy();
		expect(
			screen.getByText(
				"Copy your account number and send it to whoever is paying you.",
			),
		).toBeTruthy();
		expect(
			screen.getByLabelText("Account number 3 1 0 4 8 8 2 6 5 1"),
		).toBeTruthy();
		expect(screen.getByText("Paga")).toBeTruthy();
		expect(screen.getByText("Satar Sarafa")).toBeTruthy();
		expect(screen.getByText("Free")).toBeTruthy();
		expect(screen.getByText("We’ll notify you")).toBeTruthy();
	});

	it("takes everything from the API", async () => {
		mockClient.api.account.getDetails = async () => ({
			accountNumber: "1234567890",
			bankName: "Other Bank",
			accountName: "Someone Else",
		});
		await open();
		expect(
			screen.getByLabelText("Account number 1 2 3 4 5 6 7 8 9 0"),
		).toBeTruthy();
		expect(screen.getByText("Other Bank")).toBeTruthy();
		expect(screen.getByText("Someone Else")).toBeTruthy();
	});

	it("copies the number, says Copied for a moment and then goes back", async () => {
		await open();
		await fireEvent.press(btn("Copy account number"));
		expect(Clipboard.setStringAsync).toHaveBeenCalledWith("3104882651");
		expect(await screen.findByRole("button", { name: "Copied" })).toBeTruthy();
		await act(async () => {
			jest.advanceTimersByTime(1000);
		});
		expect(btn("Copied")).toBeTruthy();
		await act(async () => {
			jest.advanceTimersByTime(1000);
		});
		expect(btn("Copy account number")).toBeTruthy();
	});

	it("does not claim it copied when the clipboard refuses", async () => {
		(Clipboard.setStringAsync as jest.Mock).mockRejectedValue(new Error("no"));
		await open();
		await fireEvent.press(btn("Copy account number"));
		await waitFor(() => expect(Clipboard.setStringAsync).toHaveBeenCalled());
		await act(async () => {});
		expect(screen.queryByRole("button", { name: "Copied" })).toBeNull();
	});

	it("shares the name, the bank and the number", async () => {
		await open();
		await fireEvent.press(btn("Share account details"));
		const { message } = shareSpy.mock.calls[0][0] as { message: string };
		expect(message).toBe("Satar Sarafa\nPaga\n310 488 2651");
	});

	it("survives the share sheet failing", async () => {
		shareSpy.mockRejectedValue(new Error("no"));
		await open();
		await fireEvent.press(btn("Share account details"));
		await act(async () => {});
		expect(screen.getByLabelText("Account details")).toBeTruthy();
	});

	it("never logs the number", async () => {
		const logs = ["log", "info", "warn", "error", "debug"].map((m) =>
			jest.spyOn(console, m as "log").mockImplementation(() => undefined),
		);
		await open();
		await fireEvent.press(btn("Copy account number"));
		await fireEvent.press(btn("Share account details"));
		await act(async () => {});
		for (const spy of logs) {
			expect(JSON.stringify(spy.mock.calls)).not.toContain("3104882651");
			spy.mockRestore();
		}
	});

	it("shows a placeholder while loading, and no Share button yet", async () => {
		mockClient = createMockApi({ delayMs: 200 });
		await renderThemed(<ReceiveScreen />);
		expect(screen.getByTestId("receive-loading")).toBeTruthy();
		expect(
			screen.queryByRole("button", { name: "Share account details" }),
		).toBeNull();
		await screen.findByLabelText("Account details");
	});

	it("explains a failure and loads again", async () => {
		mockClient.controls.failNext = new ApiError("network");
		await renderThemed(<ReceiveScreen />);
		expect(await screen.findByText(/No connection/)).toBeTruthy();
		await fireEvent.press(btn("Try again"));
		expect(await screen.findByLabelText("Account details")).toBeTruthy();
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
