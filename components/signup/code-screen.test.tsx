import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { ApiError } from "../../services/api/errors";
import { createMockApi } from "../../services/api/mock";
import { useSignup } from "../../stores/signup";
import { renderThemed } from "../ui/test-utils";
import { CodeScreen } from "./code-screen";

const mockRouter = {
	push: jest.fn(),
	replace: jest.fn(),
	back: jest.fn(),
	canGoBack: jest.fn(() => true),
};
const mockRedirect = jest.fn();
jest.mock("expo-router", () => ({
	useRouter: () => mockRouter,
	Redirect: ({ href }: { href: string }) => {
		mockRedirect(href);
		return null;
	},
}));

let mockClient = createMockApi({ delayMs: 0 });
jest.mock("../../services/api", () => ({
	...jest.requireActual("../../services/api"),
	getApi: () => mockClient.api,
}));

const PHONE = "+2348035550142";

beforeEach(async () => {
	jest.useFakeTimers({ advanceTimers: true });
	mockClient = createMockApi({ delayMs: 0 });
	useSignup.getState().reset();
	useSignup.getState().setPhone(PHONE, "803 555 0142");
	await mockClient.api.auth.requestOtp(PHONE);
	for (const fn of [
		mockRouter.push,
		mockRouter.replace,
		mockRouter.back,
		mockRedirect,
	])
		fn.mockClear();
});
afterEach(() => jest.useRealTimers());

const input = () => screen.getByLabelText("6-digit code");
const cont = () => screen.getByRole("button", { name: "Continue" });
const enter = (code: string) => fireEvent.changeText(input(), code);

describe("CodeScreen", () => {
	it("shows where the code was sent and the step", async () => {
		await renderThemed(<CodeScreen />);
		expect(screen.getByText("Enter the code")).toBeTruthy();
		expect(screen.getByText("Sent to 0803 555 0142.")).toBeTruthy();
		expect(screen.getByText("2 of 5")).toBeTruthy();
	});
	it("sends the user to the phone step when there is no phone", async () => {
		useSignup.getState().reset();
		await renderThemed(<CodeScreen />);
		expect(mockRedirect).toHaveBeenCalledWith("/phone");
		expect(screen.queryByText("Enter the code")).toBeNull();
	});
	it("enables Continue only with six digits", async () => {
		await renderThemed(<CodeScreen />);
		expect(cont()).toBeDisabled();
		await enter("12345");
		expect(cont()).toBeDisabled();
		await enter("123456");
		expect(cont()).toBeEnabled();
	});
	it("verifies the code, keeps only the token, and opens the identity step", async () => {
		const verify = jest.spyOn(mockClient.api.auth, "verifyOtp");
		await renderThemed(<CodeScreen />);
		await enter("123456");
		await fireEvent.press(cont());
		await waitFor(() =>
			expect(mockRouter.push).toHaveBeenCalledWith("/identity"),
		);
		expect(verify).toHaveBeenCalledWith({ phone: PHONE, code: "123456" });
		expect(useSignup.getState().token).toMatch(/^mock-signup-token/);
		expect(JSON.stringify(useSignup.getState())).not.toContain("123456");
	});
	it("clears the cells as soon as the request is sent", async () => {
		let release: (v: { token: string }) => void = () => {};
		jest.spyOn(mockClient.api.auth, "verifyOtp").mockImplementation(
			() =>
				new Promise((r) => {
					release = r;
				}),
		);
		await renderThemed(<CodeScreen />);
		await enter("123456");
		await fireEvent.press(cont());
		expect(input().props.value).toBe("");
		await act(async () => release({ token: "t" }));
	});
	it("shows the message and lets the user type again after a wrong code", async () => {
		await renderThemed(<CodeScreen />);
		await enter("000000");
		await fireEvent.press(cont());
		expect(
			await screen.findByText("That code isn’t right. Check it and try again."),
		).toBeTruthy();
		expect(input().props.value).toBe("");
		expect(mockRouter.push).not.toHaveBeenCalled();
		await enter("123456");
		expect(cont()).toBeEnabled();
	});
	it("explains a lockout and keeps Continue disabled", async () => {
		mockClient.controls.failNext = new ApiError("locked", undefined, {
			retryAfterSeconds: 900,
		});
		await renderThemed(<CodeScreen />);
		await enter("123456");
		await fireEvent.press(cont());
		expect(
			await screen.findByText("Too many wrong codes. Try again in 15 minutes."),
		).toBeTruthy();
		await enter("123456");
		expect(cont()).toBeDisabled();
	});
	it("shows a plain message for a network failure", async () => {
		mockClient.controls.failNext = new ApiError("network");
		await renderThemed(<CodeScreen />);
		await enter("123456");
		await fireEvent.press(cont());
		expect(
			await screen.findByText(
				"No connection. Check your internet and try again.",
			),
		).toBeTruthy();
	});
	it("counts down from 1:00 and offers Resend at zero", async () => {
		await renderThemed(<CodeScreen />);
		expect(screen.getByText("Resend code in 1:00")).toBeTruthy();
		expect(screen.queryByRole("button", { name: "Resend code" })).toBeNull();
		await act(async () => {
			jest.advanceTimersByTime(18_000);
		});
		expect(screen.getByText("Resend code in 0:42")).toBeTruthy();
		await act(async () => {
			jest.advanceTimersByTime(42_000);
		});
		expect(screen.getByRole("button", { name: "Resend code" })).toBeTruthy();
	});
	it("requests a new code, clears the cells and restarts the countdown", async () => {
		const request = jest.spyOn(mockClient.api.auth, "requestOtp");
		await renderThemed(<CodeScreen />);
		await enter("123");
		await act(async () => {
			jest.advanceTimersByTime(60_000);
		});
		await fireEvent.press(screen.getByRole("button", { name: "Resend code" }));
		await waitFor(() => expect(request).toHaveBeenCalledWith(PHONE));
		expect(input().props.value).toBe("");
		expect(await screen.findByText("Resend code in 1:00")).toBeTruthy();
		await act(async () => {
			jest.advanceTimersByTime(59_000);
		});
		expect(screen.getByText("Resend code in 0:01")).toBeTruthy();
		expect(screen.queryByRole("button", { name: "Resend code" })).toBeNull();
		await act(async () => {
			jest.advanceTimersByTime(1000);
		});
		expect(screen.getByRole("button", { name: "Resend code" })).toBeTruthy();
	});
	it("says no more codes can be sent once the limit is reached", async () => {
		for (let i = 0; i < 3; i++) await mockClient.api.auth.requestOtp(PHONE);
		await renderThemed(<CodeScreen />);
		await act(async () => {
			jest.advanceTimersByTime(60_000);
		});
		await fireEvent.press(screen.getByRole("button", { name: "Resend code" }));
		expect(
			await screen.findByText(
				"No more codes can be sent right now. Try again in 1 hour.",
			),
		).toBeTruthy();
		expect(screen.queryByRole("button", { name: "Resend code" })).toBeNull();
	});
	it("goes back to the phone step", async () => {
		await renderThemed(<CodeScreen />);
		await fireEvent.press(screen.getByRole("button", { name: "Back" }));
		expect(mockRouter.back).toHaveBeenCalled();
	});
	it("does not log the code", async () => {
		const spies = (["log", "warn", "error", "info"] as const).map((m) =>
			jest.spyOn(console, m).mockImplementation(() => {}),
		);
		await renderThemed(<CodeScreen />);
		await enter("123456");
		await fireEvent.press(cont());
		await waitFor(() => expect(mockRouter.push).toHaveBeenCalled());
		for (const spy of spies)
			expect(JSON.stringify(spy.mock.calls)).not.toContain("123456");
		for (const spy of spies) spy.mockRestore();
	});
});
