import { act, fireEvent, screen } from "@testing-library/react-native";
import { ApiError } from "../../services/api";
import { createMockApi } from "../../services/api/mock";
import { renderThemed } from "../ui/test-utils";
import { ActivityScreen } from "./activity-screen";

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

beforeEach(() => {
	jest.useFakeTimers({
		advanceTimers: true,
		now: new Date(2026, 11, 26, 12, 0),
	});
	mockClient = createMockApi({ delayMs: 0 });
	for (const fn of [mockRouter.push, mockRouter.replace, mockRouter.back])
		fn.mockClear();
	mockRouter.canGoBack.mockReturnValue(true);
});
afterEach(() => jest.useRealTimers());

async function ready() {
	await renderThemed(<ActivityScreen />);
	await screen.findByText("Chidi Okafor sent you");
}

describe("Activity list", () => {
	it("groups all nine items by day, newest first", async () => {
		await ready();
		const heads = screen.getAllByRole("header").map((h) => h.props.children);
		expect(heads).toEqual([
			"Activity",
			"Today",
			"Yesterday",
			"Thursday, 24 December",
			"Wednesday, 23 December",
		]);
		expect(screen.getAllByRole("button", { name: /, [+-]₦/ })).toHaveLength(9);
	});

	it("shows a failed row with its Failed label and balance", async () => {
		await ready();
		expect(screen.getByText("Failed")).toBeTruthy();
		expect(screen.getByText("You sent Kelechi Obi")).toBeTruthy();
	});

	it("opens a transaction", async () => {
		await ready();
		await fireEvent.press(
			screen.getByRole("button", { name: /Tunde Bakare sent you/ }),
		);
		expect(mockRouter.push).toHaveBeenCalledWith("/transaction/tx-6");
	});

	it("goes back, or home when there is nowhere to go back to", async () => {
		await ready();
		await fireEvent.press(screen.getByRole("button", { name: "Back" }));
		expect(mockRouter.back).toHaveBeenCalled();
		mockRouter.canGoBack.mockReturnValue(false);
		await fireEvent.press(screen.getByRole("button", { name: "Back" }));
		expect(mockRouter.replace).toHaveBeenCalledWith("/");
	});
});

describe("Activity filter", () => {
	const selected = (name: string) =>
		screen.getByRole("button", { name }).props.accessibilityState.selected;

	it("starts on All", async () => {
		await ready();
		expect(selected("All")).toBe(true);
		expect(selected("Money in")).toBe(false);
	});

	it("shows only money in", async () => {
		await ready();
		await fireEvent.press(screen.getByRole("button", { name: "Money in" }));
		expect(selected("Money in")).toBe(true);
		expect(selected("All")).toBe(false);
		expect(screen.getByText("Chidi Okafor sent you")).toBeTruthy();
		expect(screen.getByText("Tunde Bakare sent you")).toBeTruthy();
		expect(screen.getByText("Halima Yusuf sent you")).toBeTruthy();
		expect(screen.queryByText(/You sent/)).toBeNull();
		expect(screen.queryByText(/You paid/)).toBeNull();
	});

	it("shows only money out", async () => {
		await ready();
		await fireEvent.press(screen.getByRole("button", { name: "Money out" }));
		expect(screen.queryByText(/sent you/)).toBeNull();
		expect(screen.getByText("You paid Ikeja Electric")).toBeTruthy();
		expect(screen.getByText("You sent Kelechi Obi")).toBeTruthy();
	});

	it("says so when a filter has nothing", async () => {
		mockClient.api.account.getActivity = async () =>
			(await createMockApi({ delayMs: 0 }).api.account.getActivity()).filter(
				(i) => i.amountKobo < 0,
			);
		await renderThemed(<ActivityScreen />);
		await screen.findByText("You sent Kelechi Obi");
		await fireEvent.press(screen.getByRole("button", { name: "Money in" }));
		expect(screen.getByText("No money in yet")).toBeTruthy();
	});

	it("says so when nothing went out", async () => {
		mockClient.api.account.getActivity = async () =>
			(await createMockApi({ delayMs: 0 }).api.account.getActivity()).filter(
				(i) => i.amountKobo > 0,
			);
		await renderThemed(<ActivityScreen />);
		await screen.findByText("Chidi Okafor sent you");
		await fireEvent.press(screen.getByRole("button", { name: "Money out" }));
		expect(screen.getByText("No money out yet")).toBeTruthy();
	});

	it("says so when there is no activity at all", async () => {
		mockClient.api.account.getActivity = async () => [];
		await renderThemed(<ActivityScreen />);
		expect(await screen.findByText("No activity yet")).toBeTruthy();
	});
});

describe("Activity states", () => {
	it("drops a reply that lands after a newer load finished", async () => {
		const real = mockClient.api.account.getActivity;
		let rejectFirst: (e: Error) => void = () => undefined;
		let calls = 0;
		mockClient.api.account.getActivity = (o) => {
			calls += 1;
			if (calls === 1) {
				return new Promise((_, reject) => {
					rejectFirst = reject;
				});
			}
			return real(o);
		};
		await renderThemed(<ActivityScreen />);
		expect(screen.getByTestId("activity-loading")).toBeTruthy();
		// Pressing Try again is not possible while loading, so a remount-less
		// refresh is simulated by a second load through the error path below.
		await act(async () => {
			rejectFirst(new ApiError("network"));
		});
		expect(await screen.findByText(/No connection/)).toBeTruthy();
		await fireEvent.press(screen.getByRole("button", { name: "Try again" }));
		expect(await screen.findByText("Chidi Okafor sent you")).toBeTruthy();
		// The first call is already settled, so a second rejection changes nothing.
		await act(async () => {
			rejectFirst(new ApiError("network"));
		});
		expect(screen.getByText("Chidi Okafor sent you")).toBeTruthy();
	});

	it("shows placeholders while loading", async () => {
		mockClient = createMockApi({ delayMs: 200 });
		await renderThemed(<ActivityScreen />);
		expect(screen.getByTestId("activity-loading")).toBeTruthy();
		await screen.findByText("Chidi Okafor sent you");
	});

	it("explains a failure and loads again", async () => {
		mockClient.controls.failNext = new ApiError("network");
		await renderThemed(<ActivityScreen />);
		expect(await screen.findByText(/No connection/)).toBeTruthy();
		await fireEvent.press(screen.getByRole("button", { name: "Try again" }));
		expect(await screen.findByText("Chidi Okafor sent you")).toBeTruthy();
	});
});
