import {
	act,
	fireEvent,
	screen,
	waitFor,
	within,
} from "@testing-library/react-native";
import * as Clipboard from "expo-clipboard";
import { ApiError } from "../../services/api";
import { createMockApi } from "../../services/api/mock";
import { useNotifications } from "../../stores/notifications";
import { useSession } from "../../stores/session";
import { renderThemed } from "../ui/test-utils";
import { HomeScreen } from "./home-screen";

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };
jest.mock("expo-router", () => ({ useRouter: () => mockRouter }));
jest.mock("expo-clipboard", () => ({ setStringAsync: jest.fn() }));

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

beforeEach(() => {
	jest.useFakeTimers({
		advanceTimers: true,
		now: new Date(2026, 11, 26, 18, 30),
	});
	mockClient = createMockApi({ delayMs: 0 });
	useNotifications.getState().reset();
	useSession.setState({
		...useSession.getInitialState(),
		status: "signed-in",
		profile,
	});
	mockRouter.push.mockClear();
	(Clipboard.setStringAsync as jest.Mock).mockReset();
});
afterEach(() => jest.useRealTimers());

async function ready() {
	await renderThemed(<HomeScreen />);
	await screen.findByLabelText("248,350.75 naira");
}

describe("Home scroll", () => {
	it("hides the scroll bar", async () => {
		await ready();
		expect(JSON.stringify(screen.toJSON())).toContain(
			'"showsVerticalScrollIndicator":false',
		);
	});
});

describe("Recent activity", () => {
	it("shows at most 10 items however many the service returns", async () => {
		const real = mockClient.api.account.getActivity;
		const first = (await real())[0];
		if (!first) throw new Error("seed");
		mockClient.api.account.getActivity = async () =>
			Array.from({ length: 15 }, (_, i) => ({ ...first, id: `x-${i}` }));
		await ready();
		expect(screen.getAllByRole("button", { name: /, \S₦/ })).toHaveLength(10);
	});

	it("asks the service for 10", async () => {
		const spy = jest.spyOn(mockClient.api.account, "getActivity");
		await ready();
		expect(spy).toHaveBeenCalledWith({ limit: 10 });
	});
});

describe("Home header", () => {
	it("greets by the time of day and shows the name and initials", async () => {
		await ready();
		expect(screen.getByText("Good evening")).toBeTruthy();
		expect(screen.getByText("Satar Sarafa")).toBeTruthy();
		expect(
			screen.getByText("SS", { includeHiddenElements: true }),
		).toBeTruthy();
	});

	it("labels the bell with the unread count and opens Notifications", async () => {
		await ready();
		const bell = await screen.findByRole("button", {
			name: "Notifications, 3 unread",
		});
		expect(within(bell).getByText("3")).toBeTruthy();
		await fireEvent.press(bell);
		expect(mockRouter.push).toHaveBeenCalledWith("/notifications");
	});

	it("has no count when nothing is unread", async () => {
		await mockClient.api.notifications.markAllRead();
		await ready();
		await waitFor(() =>
			expect(useNotifications.getState().status).toBe("ready"),
		);
		const bell = await screen.findByRole("button", { name: "Notifications" });
		expect(within(bell).queryByText(/\d/)).toBeNull();
	});
});

describe("Home balance", () => {
	it("shows the balance from the API in naira", async () => {
		await ready();
		expect(screen.getByLabelText("248,350.75 naira")).toBeTruthy();
	});

	it("hides and shows the balance and the running balances", async () => {
		await ready();
		expect(screen.getByText("₦248,350.75")).toBeTruthy();
		await fireEvent.press(screen.getByRole("button", { name: "Hide balance" }));
		expect(screen.getByLabelText("Balance hidden")).toBeTruthy();
		expect(screen.queryByLabelText("248,350.75 naira")).toBeNull();
		expect(screen.queryByText("₦248,350.75")).toBeNull();
		expect(screen.getAllByText("••••").length).toBeGreaterThan(0);
		expect(screen.queryByText("+₦25,000")).toBeNull();
		await fireEvent.press(screen.getByRole("button", { name: "Show balance" }));
		expect(screen.getByLabelText("248,350.75 naira")).toBeTruthy();
	});

	it("reads the account number digit by digit", async () => {
		await ready();
		expect(
			screen.getByLabelText("Account number 3 1 0 4 8 8 2 6 5 1"),
		).toBeTruthy();
	});

	it("copies the account number and says so for a moment", async () => {
		(Clipboard.setStringAsync as jest.Mock).mockResolvedValue(true);
		await ready();
		const logs = ["log", "info", "warn", "error", "debug"].map((m) =>
			jest.spyOn(console, m as "log").mockImplementation(() => undefined),
		);
		await fireEvent.press(
			screen.getByRole("button", { name: "Copy account number" }),
		);
		expect(Clipboard.setStringAsync).toHaveBeenCalledWith("3104882651");
		for (const spy of logs) {
			expect(JSON.stringify(spy.mock.calls)).not.toContain("3104882651");
			spy.mockRestore();
		}
		expect(await screen.findByRole("button", { name: "Copied" })).toBeTruthy();
		await waitFor(() => jest.advanceTimersByTime(2000));
		expect(
			await screen.findByRole("button", { name: "Copy account number" }),
		).toBeTruthy();
	});

	it("does not claim it copied when the clipboard refuses", async () => {
		(Clipboard.setStringAsync as jest.Mock).mockRejectedValue(new Error("no"));
		await ready();
		await fireEvent.press(
			screen.getByRole("button", { name: "Copy account number" }),
		);
		await waitFor(() => expect(Clipboard.setStringAsync).toHaveBeenCalled());
		await act(async () => {});
		expect(screen.queryByRole("button", { name: "Copied" })).toBeNull();
	});
});

describe("Home quick actions and activity", () => {
	it.each([
		["Send", "/send"],
		["Receive", "/receive"],
		["Airtime", "/airtime"],
		["Electricity", "/electricity"],
	])("%s opens %s", async (label, path) => {
		await ready();
		await fireEvent.press(screen.getByRole("button", { name: label }));
		expect(mockRouter.push).toHaveBeenCalledWith(path);
	});

	it("lists recent items with signed amounts under their days", async () => {
		await ready();
		expect(screen.getByText("Today")).toBeTruthy();
		expect(screen.getByText("Yesterday")).toBeTruthy();
		expect(screen.getByText("Chidi Okafor sent you")).toBeTruthy();
		expect(screen.getByText("+₦25,000")).toBeTruthy();
		expect(screen.getByText("-₦15,060")).toBeTruthy();
		expect(screen.getByText("You bought MTN airtime")).toBeTruthy();
		expect(screen.getByText("You paid Ikeja Electric")).toBeTruthy();
		expect(screen.getByText("You sent Bukola Salami")).toBeTruthy();
		// The sixth seed item now shows: Home takes up to 10.
		expect(screen.getByText(/Kelechi/)).toBeTruthy();
	});

	it("marks a pending item", async () => {
		await ready();
		expect(screen.getByText("Pending")).toBeTruthy();
	});

	it("marks a failed item and still shows the balance the API returned", async () => {
		mockClient.api.account.getActivity = async () => [
			{
				id: "tx-9",
				kind: "sent",
				name: "Kelechi Obi",
				amountKobo: -700_000,
				balanceAfterKobo: 24_835_075,
				status: "failed",
				createdAt: new Date().toISOString(),
			},
		];
		await ready();
		expect(screen.getByText("Failed")).toBeTruthy();
		expect(screen.getByText("-₦7,000")).toBeTruthy();
		expect(screen.getAllByText("₦248,350.75").length).toBeGreaterThan(0);
	});

	it("opens a transaction and View all", async () => {
		await ready();
		await fireEvent.press(
			screen.getByRole("button", { name: /Chidi Okafor sent you/ }),
		);
		expect(mockRouter.push).toHaveBeenCalledWith("/transaction/tx-1");
		await fireEvent.press(
			screen.getByRole("button", { name: "View all activity" }),
		);
		expect(mockRouter.push).toHaveBeenCalledWith("/activity");
	});

	it("says so when there is no activity", async () => {
		mockClient.api.account.getActivity = async () => [];
		await ready();
		expect(screen.getByText("No activity yet")).toBeTruthy();
	});
});

describe("Home states", () => {
	it("shows placeholders and no number while loading", async () => {
		mockClient = createMockApi({ delayMs: 200 });
		await renderThemed(<HomeScreen />);
		expect(screen.getByTestId("home-loading")).toBeTruthy();
		expect(screen.queryByLabelText(/naira/)).toBeNull();
		await screen.findByLabelText("248,350.75 naira");
	});

	it("explains a failure and loads again on Try again", async () => {
		mockClient.controls.failNext = new ApiError("network");
		await renderThemed(<HomeScreen />);
		expect(
			await screen.findByText(
				"No connection. Check your internet and try again.",
			),
		).toBeTruthy();
		expect(screen.queryByLabelText(/naira/)).toBeNull();
		await fireEvent.press(screen.getByRole("button", { name: "Try again" }));
		expect(await screen.findByLabelText("248,350.75 naira")).toBeTruthy();
	});

	it("does not call a timeout a failed payment", async () => {
		mockClient.controls.failNext = new ApiError("timeout");
		await renderThemed(<HomeScreen />);
		expect(await screen.findByText(/taking longer than expected/)).toBeTruthy();
		expect(screen.queryByText(/failed/i)).toBeNull();
	});
});
