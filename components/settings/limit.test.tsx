import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { ApiError } from "../../services/api";
import { createMockApi } from "../../services/api/mock";
import { renderThemed } from "../ui/test-utils";
import { LimitScreen } from "./limit-screen";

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
	mockClient = createMockApi({ delayMs: 0 });
	for (const fn of [mockRouter.push, mockRouter.replace, mockRouter.back])
		fn.mockClear();
});

const btn = (name: string | RegExp) => screen.getByRole("button", { name });
const input = () => screen.getByLabelText("Most you can send in a day");
const off = () =>
	btn("Save limit").props.accessibilityState.disabled as boolean;
async function pin(digits: string) {
	for (const d of digits) await fireEvent.press(btn(d));
}
async function open() {
	await renderThemed(<LimitScreen />);
	await screen.findByText("Choose a limit");
}
async function toPin(value = "100000") {
	await open();
	await fireEvent.changeText(input(), value);
	await fireEvent.press(btn("Save limit"));
	await screen.findByText("Enter your PIN");
}

describe("Transfer limit", () => {
	it("shows the limit, what is used and what is left, all from the API", async () => {
		await open();
		expect(input().props.value).toBe("₦200,000");
		expect(screen.getByText("Used today ₦16,060")).toBeTruthy();
		expect(screen.getByText("₦183,940 left")).toBeTruthy();
		expect(
			screen.getByLabelText("₦16,060 of ₦200,000 used today"),
		).toBeTruthy();
		expect(screen.getByText("You can change this any time.")).toBeTruthy();
	});

	it("lists the four presets and highlights the current one", async () => {
		await open();
		for (const o of ["₦50,000", "₦100,000", "₦200,000", "₦500,000"])
			expect(btn(o)).toBeTruthy();
		expect(btn("₦200,000").props.accessibilityState.selected).toBe(true);
		expect(btn("₦100,000").props.accessibilityState.selected).toBe(false);
	});

	it("takes the presets from the API", async () => {
		const real = mockClient.api.limits.get;
		mockClient.api.limits.get = async () => ({
			...(await real()),
			optionsKobo: [7_000_000, 8_000_000, 9_000_000, 10_000_000],
		});
		await open();
		expect(btn("₦70,000")).toBeTruthy();
		expect(screen.queryByRole("button", { name: "₦50,000" })).toBeNull();
	});

	it("changes the field and the bar with a preset", async () => {
		await open();
		await fireEvent.press(btn("₦50,000"));
		expect(input().props.value).toBe("₦50,000");
		expect(btn("₦50,000").props.accessibilityState.selected).toBe(true);
		// Used and left are what the service said for the saved limit, not worked out here.
		expect(screen.getByText("₦183,940 left")).toBeTruthy();
	});

	it("keeps the left figure from the service while typing", async () => {
		await open();
		await fireEvent.changeText(input(), "10000");
		expect(screen.getByText("₦183,940 left")).toBeTruthy();
		expect(
			screen.getByLabelText("₦16,060 of ₦200,000 used today"),
		).toBeTruthy();
	});

	it("keeps Save off until the limit differs and is above zero", async () => {
		await open();
		expect(off()).toBe(true);
		await fireEvent.changeText(input(), "100000");
		expect(off()).toBe(false);
		await fireEvent.changeText(input(), "200000");
		expect(off()).toBe(true);
		await fireEvent.changeText(input(), "0");
		expect(off()).toBe(true);
		await fireEvent.changeText(input(), "");
		expect(off()).toBe(true);
	});

	it("says what will happen for a lower and for a higher limit", async () => {
		await open();
		await fireEvent.changeText(input(), "100000");
		expect(
			screen.getByText(
				"A lower limit starts right away. We’ll ask for your PIN.",
			),
		).toBeTruthy();
		await fireEvent.changeText(input(), "300000");
		expect(
			screen.getByText("To raise your limit, we’ll ask for your PIN."),
		).toBeTruthy();
	});

	it("asks for the PIN with the new limit, and saves it with the right PIN", async () => {
		const set = jest.spyOn(mockClient.api.limits, "set");
		await toPin("100000");
		expect(screen.getByText("New limit ₦100,000 a day")).toBeTruthy();
		await pin("4829");
		expect(await screen.findByText("Your new limit is saved.")).toBeTruthy();
		expect(set).toHaveBeenCalledTimes(1);
		expect(set).toHaveBeenCalledWith({ dailyKobo: 10_000_000, pin: "4829" });
		expect(input().props.value).toBe("₦100,000");
		expect(screen.getByText("₦83,940 left")).toBeTruthy();
		expect((await mockClient.api.limits.get()).dailyKobo).toBe(10_000_000);
		expect(off()).toBe(true);
	});

	it("says Wrong PIN with the tries left and leaves the limit alone", async () => {
		await toPin();
		await pin("1111");
		expect(await screen.findByText("Wrong PIN. 2 tries left.")).toBeTruthy();
		expect((await mockClient.api.limits.get()).dailyKobo).toBe(20_000_000);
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

	it("sends one request even if the pad is hammered", async () => {
		const real = mockClient.api.limits.set;
		let release: () => void = () => undefined;
		const set = jest.fn(
			(r: { dailyKobo: number; pin: string }) =>
				new Promise((resolve) => {
					release = () => resolve(real(r));
				}),
		);
		mockClient.api.limits.set = set as never;
		await toPin();
		await pin("4829");
		await pin("4829");
		expect(set).toHaveBeenCalledTimes(1);
		await act(async () => {
			release();
			await new Promise((r) => setTimeout(r, 20));
		});
		expect(await screen.findByText("Your new limit is saved.")).toBeTruthy();
	});

	it("closes the sheet and says what went wrong on a refusal", async () => {
		await toPin();
		mockClient.api.limits.set = async () => {
			throw new ApiError("validation", undefined, {
				fields: { limit: "Choose a limit up to ₦5,000,000." },
			});
		};
		await pin("4829");
		expect(
			await screen.findByText("Choose a limit up to ₦5,000,000."),
		).toBeTruthy();
		expect(screen.queryByText("Enter your PIN")).toBeNull();
		expect(input().props.value).toBe("₦100,000");
	});

	it("closes the sheet with a plain message on a network error", async () => {
		await toPin();
		mockClient.controls.failNext = new ApiError("network");
		await pin("4829");
		expect(await screen.findByText(/No connection/)).toBeTruthy();
	});

	it("never logs the PIN", async () => {
		const logs = ["log", "info", "warn", "error", "debug"].map((m) =>
			jest.spyOn(console, m as "log").mockImplementation(() => undefined),
		);
		await toPin();
		await pin("7391");
		await screen.findByText(/Wrong PIN/);
		await pin("4829");
		await screen.findByText("Your new limit is saved.");
		for (const spy of logs) {
			expect(JSON.stringify(spy.mock.calls)).not.toContain("7391");
			expect(JSON.stringify(spy.mock.calls)).not.toContain("4829");
			spy.mockRestore();
		}
	});

	it("shows placeholders while loading and offers Try again on a failure", async () => {
		mockClient = createMockApi({ delayMs: 200 });
		await renderThemed(<LimitScreen />);
		expect(screen.getByTestId("limit-loading")).toBeTruthy();
		await screen.findByText("Choose a limit");
		mockClient = createMockApi({ delayMs: 0 });
		mockClient.controls.failNext = new ApiError("timeout");
		await renderThemed(<LimitScreen />);
		expect(await screen.findByText(/taking longer than expected/)).toBeTruthy();
		await fireEvent.press(
			screen.getAllByRole("button", { name: "Try again" })[0],
		);
		expect(
			(await screen.findAllByText("Choose a limit")).length,
		).toBeGreaterThan(0);
	});

	it("goes back, or home when there is nowhere to go", async () => {
		await open();
		await fireEvent.press(btn("Back"));
		expect(mockRouter.back).toHaveBeenCalled();
		mockRouter.canGoBack.mockReturnValue(false);
		await fireEvent.press(btn("Back"));
		expect(mockRouter.replace).toHaveBeenCalledWith("/");
		mockRouter.canGoBack.mockReturnValue(true);
	});
});
