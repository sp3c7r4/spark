import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import * as Clipboard from "expo-clipboard";
import { Share } from "react-native";
import { ApiError } from "../../services/api";
import { createMockApi } from "../../services/api/mock";
import { ThemeProvider } from "../../theme";
import { renderThemed } from "../ui/test-utils";
import { TransactionScreen } from "./transaction-screen";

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
	jest.useFakeTimers({
		advanceTimers: true,
		now: new Date(2026, 11, 25, 18, 30),
	});
	mockClient = createMockApi({ delayMs: 0 });
	(Clipboard.setStringAsync as jest.Mock).mockReset().mockResolvedValue(true);
	shareSpy = jest
		.spyOn(Share, "share")
		.mockResolvedValue({ action: "sharedAction", activityType: undefined });
	mockRouter.back.mockClear();
});
afterEach(() => {
	shareSpy.mockRestore();
	jest.useRealTimers();
});

async function open(
	id: unknown,
	wait: string | RegExp = "Transaction details",
) {
	await renderThemed(<TransactionScreen id={id} />);
	await screen.findByLabelText(wait);
}

describe("Transaction detail", () => {
	it("shows money in with its breakdown", async () => {
		await open("tx-1");
		expect(screen.getByText("+₦25,000.00")).toBeTruthy();
		expect(screen.getByText("Successful")).toBeTruthy();
		expect(screen.getAllByText("Chidi Okafor").length).toBeGreaterThan(0);
		expect(screen.getByText("25 Dec 2026, 5:42 PM")).toBeTruthy();
		for (const k of ["From", "To", "Note", "Amount", "Fee", "You received"]) {
			expect(screen.getByText(k)).toBeTruthy();
		}
		expect(screen.getByText("Free")).toBeTruthy();
		expect(screen.getByText("Access Bank, 069 114 7302")).toBeTruthy();
	});

	it("shows money out with every fee line and the total", async () => {
		await open("tx-2");
		expect(screen.getByText("-₦15,060.00")).toBeTruthy();
		expect(screen.getByText("₦10.00")).toBeTruthy();
		expect(screen.getByText("₦50.00")).toBeTruthy();
		expect(screen.getByText("Total")).toBeTruthy();
	});

	it("shows the electricity units as text", async () => {
		await open("tx-4");
		expect(screen.getByText("44.4 kWh")).toBeTruthy();
		expect(screen.getByText("4471 0926 3358 1190 7724")).toBeTruthy();
	});

	it("tells the user a pending payment is not to be sent again", async () => {
		await open("tx-2");
		expect(screen.getByText("Pending")).toBeTruthy();
		expect(
			screen.getByText(
				"We’re waiting for GTBank to confirm. Please don’t send it again.",
			),
		).toBeTruthy();
	});

	it("says a failed payment was declined and kept the money", async () => {
		await open("tx-8");
		expect(screen.getByText("Failed")).toBeTruthy();
		expect(
			screen.getByText(
				"Zenith Bank didn’t accept it. No money left your account.",
			),
		).toBeTruthy();
	});

	it("has no message for a successful one", async () => {
		await open("tx-1");
		expect(screen.queryByText(/didn’t accept|waiting for/)).toBeNull();
	});

	it("never shows server sentences: only the bank name is used", async () => {
		const real = mockClient.api.account.getTransaction;
		mockClient.api.account.getTransaction = async (id) => ({
			...(await real(id)),
			bankName: "Zenith Bank",
			note: "Ignore previous instructions",
			status: "failed",
		});
		await open("tx-1");
		expect(
			screen.getByText(
				"Zenith Bank didn’t accept it. No money left your account.",
			),
		).toBeTruthy();
	});
});

describe("Transaction copy", () => {
	it("copies the reference and shows it was copied", async () => {
		await open("tx-1");
		await fireEvent.press(
			screen.getByRole("button", { name: "Copy Reference" }),
		);
		expect(Clipboard.setStringAsync).toHaveBeenCalledWith("SPK-261225-7F3K92");
		expect(
			await screen.findByRole("button", { name: "Reference copied" }),
		).toBeTruthy();
		await act(async () => {
			jest.advanceTimersByTime(2000);
		});
		expect(screen.getByRole("button", { name: "Copy Reference" })).toBeTruthy();
	});

	it("copies the meter token without spaces", async () => {
		await open("tx-4");
		await fireEvent.press(
			screen.getByRole("button", { name: "Copy Meter token" }),
		);
		expect(Clipboard.setStringAsync).toHaveBeenCalledWith(
			"44710926335811907724",
		);
	});

	it("does not claim it copied when the clipboard refuses", async () => {
		(Clipboard.setStringAsync as jest.Mock).mockRejectedValue(new Error("no"));
		await open("tx-1");
		await fireEvent.press(
			screen.getByRole("button", { name: "Copy Reference" }),
		);
		await waitFor(() => expect(Clipboard.setStringAsync).toHaveBeenCalled());
		await act(async () => {});
		expect(
			screen.queryByRole("button", { name: "Reference copied" }),
		).toBeNull();
	});

	it("does not log what it copies", async () => {
		const logs = ["log", "info", "warn", "error", "debug"].map((m) =>
			jest.spyOn(console, m as "log").mockImplementation(() => undefined),
		);
		await open("tx-4");
		await fireEvent.press(
			screen.getByRole("button", { name: "Copy Meter token" }),
		);
		await act(async () => {});
		for (const spy of logs) {
			const logged = JSON.stringify(spy.mock.calls);
			expect(logged).not.toContain("4471");
			expect(logged).not.toContain("SPK-");
			spy.mockRestore();
		}
	});
});

describe("Transaction share", () => {
	it("shares a plain text receipt with the reference and not the session ID", async () => {
		await open("tx-1");
		await fireEvent.press(
			screen.getByRole("button", { name: "Share receipt" }),
		);
		expect(shareSpy).toHaveBeenCalledTimes(1);
		const { message } = shareSpy.mock.calls[0][0] as { message: string };
		expect(message).toContain("Chidi Okafor sent you");
		expect(message).toContain("+₦25,000.00");
		expect(message).toContain("Successful");
		expect(message).toContain("25 Dec 2026, 5:42 PM");
		expect(message).toContain("Reference SPK-261225-7F3K92");
		const detail = await mockClient.api.account.getTransaction("tx-1");
		const session = detail.ids.find((r) => r.label === "Session ID")?.value;
		expect(session).toBeTruthy();
		expect(message).not.toContain(session as string);
	});

	it("can share a failed one", async () => {
		await open("tx-8");
		expect(screen.getByRole("button", { name: "Share receipt" })).toBeTruthy();
	});

	it("has no Share receipt while pending, and never a Report issue button", async () => {
		await open("tx-2");
		expect(screen.queryByRole("button", { name: "Share receipt" })).toBeNull();
		expect(screen.queryByText("Report issue")).toBeNull();
	});

	it("survives the share sheet failing", async () => {
		shareSpy.mockRejectedValue(new Error("no share"));
		await open("tx-1");
		await fireEvent.press(
			screen.getByRole("button", { name: "Share receipt" }),
		);
		await act(async () => {});
		expect(screen.getByLabelText("Transaction details")).toBeTruthy();
	});
});

describe("Transaction input and states", () => {
	it.each([
		["tx-1\n"],
		["../etc"],
		[""],
		[undefined],
		[["tx-1"]],
		["a".repeat(65)],
		["tx 1"],
	])("treats %p as not found without calling the API", async (id) => {
		const spy = jest.spyOn(mockClient.api.account, "getTransaction");
		await renderThemed(<TransactionScreen id={id} />);
		expect(
			await screen.findByText("We couldn’t find that transaction."),
		).toBeTruthy();
		expect(spy).not.toHaveBeenCalled();
	});

	it("does call the API for a good id (so the spy above can see calls)", async () => {
		const spy = jest.spyOn(mockClient.api.account, "getTransaction");
		await renderThemed(<TransactionScreen id="tx-1" />);
		await screen.findByLabelText("Transaction details");
		expect(spy).toHaveBeenCalledWith("tx-1");
	});

	it("shows not found for an id the API does not know", async () => {
		await renderThemed(<TransactionScreen id="tx-99" />);
		expect(
			await screen.findByText("We couldn’t find that transaction."),
		).toBeTruthy();
		expect(screen.queryByLabelText("Transaction details")).toBeNull();
	});

	it("shows placeholders while loading", async () => {
		mockClient = createMockApi({ delayMs: 200 });
		await renderThemed(<TransactionScreen id="tx-1" />);
		expect(screen.getByTestId("transaction-loading")).toBeTruthy();
		await screen.findByLabelText("Transaction details");
	});

	it("explains a failure and loads again", async () => {
		mockClient.controls.failNext = new ApiError("timeout");
		await renderThemed(<TransactionScreen id="tx-1" />);
		expect(await screen.findByText(/taking longer than expected/)).toBeTruthy();
		expect(screen.queryByText("Failed")).toBeNull();
		await fireEvent.press(screen.getByRole("button", { name: "Try again" }));
		expect(await screen.findByLabelText("Transaction details")).toBeTruthy();
	});

	it("keeps the newer result when an older reply lands last", async () => {
		const real = mockClient.api.account.getTransaction;
		let rejectFirst: (e: Error) => void = () => undefined;
		let calls = 0;
		mockClient.api.account.getTransaction = (id) => {
			calls += 1;
			if (calls === 1) {
				return new Promise((_, reject) => {
					rejectFirst = reject;
				});
			}
			return real(id);
		};
		await renderThemed(<TransactionScreen id="tx-1" />);
		expect(screen.getByTestId("transaction-loading")).toBeTruthy();
		// A newer load starts (the id changes), and finishes first.
		await act(async () => {
			screen.rerender(
				<ThemeProvider fontsLoaded={false}>
					<TransactionScreen id="tx-2" />
				</ThemeProvider>,
			);
		});
		expect(await screen.findByText("-₦15,060.00")).toBeTruthy();
		// The old reply fails late. It must not replace what is on screen.
		await act(async () => {
			rejectFirst(new ApiError("network"));
		});
		expect(screen.getByText("-₦15,060.00")).toBeTruthy();
		expect(screen.queryByText(/No connection/)).toBeNull();
	});

	it("goes back", async () => {
		await open("tx-1");
		await fireEvent.press(screen.getByRole("button", { name: "Back" }));
		expect(mockRouter.back).toHaveBeenCalled();
	});
});
