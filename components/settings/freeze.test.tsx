import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { ApiError } from "../../services/api";
import { createMockApi } from "../../services/api/mock";
import { useSession } from "../../stores/session";
import { renderThemed } from "../ui/test-utils";
import { FreezeScreen } from "./freeze-screen";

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
beforeEach(() => {
	mockClient = createMockApi({ delayMs: 0 });
	useSession.setState({
		...useSession.getInitialState(),
		status: "signed-in",
		profile,
	});
	for (const fn of [mockRouter.push, mockRouter.replace, mockRouter.back])
		fn.mockClear();
	mockRouter.canGoBack.mockReturnValue(true);
});

const btn = (name: string | RegExp) => screen.getByRole("button", { name });
async function pin(digits: string) {
	for (const d of digits) await fireEvent.press(btn(d));
}

describe("Freeze account", () => {
	it("asks first, and explains what stops and what does not", async () => {
		await renderThemed(<FreezeScreen />);
		expect(screen.getByText("Freeze your account?")).toBeTruthy();
		expect(
			screen.getByText(
				"Do this if you’ve lost your phone or see a payment you don’t recognise.",
			),
		).toBeTruthy();
		expect(screen.getByText("Payments out stop")).toBeTruthy();
		expect(screen.getByText("Transfers, airtime and electricity")).toBeTruthy();
		expect(screen.getByText("You can still receive")).toBeTruthy();
		expect(
			screen.getByText("Money sent to you comes in as normal"),
		).toBeTruthy();
	});

	it("Cancel goes back and freezes nothing", async () => {
		const freeze = jest.spyOn(mockClient.api.account, "freeze");
		await renderThemed(<FreezeScreen />);
		await fireEvent.press(btn("Cancel"));
		expect(mockRouter.back).toHaveBeenCalled();
		expect(freeze).not.toHaveBeenCalled();
		expect(useSession.getState().profile?.accountState).toBe("active");
	});

	it("asks for the PIN, freezes, updates the session and shows the frozen screen", async () => {
		const freeze = jest.spyOn(mockClient.api.account, "freeze");
		await renderThemed(<FreezeScreen />);
		await fireEvent.press(btn("Freeze account"));
		expect(await screen.findByText("To freeze your account")).toBeTruthy();
		await pin("4829");
		expect(await screen.findByText("Your account is frozen")).toBeTruthy();
		expect(freeze).toHaveBeenCalledTimes(1);
		expect(freeze).toHaveBeenCalledWith({ pin: "4829" });
		expect(useSession.getState().profile?.accountState).toBe("frozen");
		expect(
			screen.getByText("No money can leave until you unfreeze it."),
		).toBeTruthy();
		expect(screen.getByText("To unfreeze")).toBeTruthy();
		expect(screen.getByText("We’ll ask for your PIN")).toBeTruthy();
		expect(screen.getByText("You can still receive")).toBeTruthy();
		expect(screen.queryByText("Freeze your account?")).toBeNull();
	});

	it("does not freeze on a wrong PIN and says the tries left", async () => {
		await renderThemed(<FreezeScreen />);
		await fireEvent.press(btn("Freeze account"));
		await screen.findByText("To freeze your account");
		await pin("1111");
		expect(await screen.findByText("Wrong PIN. 2 tries left.")).toBeTruthy();
		expect(useSession.getState().profile?.accountState).toBe("active");
		expect(screen.getByLabelText("0 of 4 digits entered")).toBeTruthy();
	});

	it("locks after three wrong PINs", async () => {
		await renderThemed(<FreezeScreen />);
		await fireEvent.press(btn("Freeze account"));
		await screen.findByText("To freeze your account");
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

	it("says what went wrong and closes the sheet when it fails", async () => {
		await renderThemed(<FreezeScreen />);
		await fireEvent.press(btn("Freeze account"));
		await screen.findByText("To freeze your account");
		mockClient.controls.failNext = new ApiError("network");
		await pin("4829");
		expect(await screen.findByText(/No connection/)).toBeTruthy();
		expect(screen.queryByText("To freeze your account")).toBeNull();
		expect(useSession.getState().profile?.accountState).toBe("active");
	});
});

describe("Frozen account screen", () => {
	beforeEach(() => {
		useSession.setState({ profile: { ...profile, accountState: "frozen" } });
	});

	it("unfreezes with the PIN and goes back to the question", async () => {
		await mockClient.api.account.freeze({ pin: "4829" });
		const thaw = jest.spyOn(mockClient.api.account, "unfreeze");
		await renderThemed(<FreezeScreen />);
		await fireEvent.press(btn("Unfreeze account"));
		expect(await screen.findByText("To unfreeze your account")).toBeTruthy();
		await pin("4829");
		expect(await screen.findByText("Freeze your account?")).toBeTruthy();
		expect(thaw).toHaveBeenCalledWith({ pin: "4829" });
		expect(useSession.getState().profile?.accountState).toBe("active");
	});

	it("stays frozen on a wrong PIN", async () => {
		await renderThemed(<FreezeScreen />);
		await fireEvent.press(btn("Unfreeze account"));
		await screen.findByText("To unfreeze your account");
		await pin("1111");
		expect(await screen.findByText("Wrong PIN. 2 tries left.")).toBeTruthy();
		expect(useSession.getState().profile?.accountState).toBe("frozen");
	});

	it("goes Back to Settings", async () => {
		await renderThemed(<FreezeScreen />);
		await fireEvent.press(btn("Back to Settings"));
		expect(mockRouter.back).toHaveBeenCalled();
		mockRouter.canGoBack.mockReturnValue(false);
		await fireEvent.press(btn("Back to Settings"));
		expect(mockRouter.replace).toHaveBeenCalledWith("/settings");
	});

	it("never logs the PIN", async () => {
		const logs = ["log", "info", "warn", "error", "debug"].map((m) =>
			jest.spyOn(console, m as "log").mockImplementation(() => undefined),
		);
		await mockClient.api.account.freeze({ pin: "4829" });
		await renderThemed(<FreezeScreen />);
		await fireEvent.press(btn("Unfreeze account"));
		await screen.findByText("To unfreeze your account");
		await pin("7391");
		await screen.findByText(/Wrong PIN/);
		for (const spy of logs) {
			expect(JSON.stringify(spy.mock.calls)).not.toContain("7391");
			spy.mockRestore();
		}
	});
});
