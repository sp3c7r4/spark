import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import * as SecureStore from "expo-secure-store";
import { ApiError } from "../../services/api/errors";
import { createMockApi } from "../../services/api/mock";
import { useSession } from "../../stores/session";
import { useSignup } from "../../stores/signup";
import { renderThemed } from "../ui/test-utils";
import { PinScreen } from "./pin-screen";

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
	await SecureStore.deleteItemAsync("spark.session.token");
	useSession.setState(useSession.getInitialState());
	useSignup.getState().reset();
	useSignup.getState().setPhone(PHONE, "803 555 0142");
	await mockClient.api.auth.requestOtp(PHONE);
	const { token } = await mockClient.api.auth.verifyOtp({
		phone: PHONE,
		code: "123456",
	});
	await mockClient.api.auth.verifyBvn({
		token,
		bvn: "22222222222",
		dateOfBirth: "1995-04-12",
	});
	useSignup.getState().setVerified(token);
	useSignup.getState().setFirstName("Satar");
	for (const fn of [
		mockRouter.push,
		mockRouter.replace,
		mockRouter.back,
		mockRedirect,
	])
		fn.mockClear();
});
afterEach(() => jest.useRealTimers());

/* @info - Types four digits on the pad, then waits out the pause that lets the last dot show. */
async function pin(digits: string) {
	for (const d of digits)
		await fireEvent.press(screen.getByRole("button", { name: d }));
	await act(async () => {
		jest.advanceTimersByTime(300);
	});
}

describe("PinScreen create and confirm", () => {
	it("asks for a PIN and shows the step", async () => {
		await renderThemed(<PinScreen />);
		expect(screen.getByText("Set your PIN")).toBeTruthy();
		expect(
			screen.getByText(
				"You’ll use these 4 digits to log in and approve payments.",
			),
		).toBeTruthy();
		expect(screen.getByText("4 of 5")).toBeTruthy();
		expect(screen.getByLabelText("0 of 4 digits entered")).toBeTruthy();
	});
	it("sends the user to the phone step without first name progress", async () => {
		useSignup.setState({ firstName: null });
		await renderThemed(<PinScreen />);
		expect(mockRedirect).toHaveBeenCalledWith("/phone");
	});
	it("shows the last dot before moving on", async () => {
		await renderThemed(<PinScreen />);
		for (const d of "2705")
			await fireEvent.press(screen.getByRole("button", { name: d }));
		expect(screen.getByLabelText("4 of 4 digits entered")).toBeTruthy();
		expect(screen.getByText("Set your PIN")).toBeTruthy();
		await act(async () => {
			jest.advanceTimersByTime(300);
		});
		expect(screen.getByText("Enter it once more")).toBeTruthy();
		expect(
			screen.getByText("Just to be sure you’ll remember it."),
		).toBeTruthy();
		expect(screen.getByLabelText("0 of 4 digits entered")).toBeTruthy();
	});
	it.each(["1111", "1234", "4321"])(
		"refuses %s and stays on Set your PIN",
		async (weak) => {
			await renderThemed(<PinScreen />);
			await pin(weak);
			expect(
				screen.getByText("That’s too easy to guess. Try another."),
			).toBeTruthy();
			expect(screen.getByText("Set your PIN")).toBeTruthy();
			expect(screen.getByLabelText("0 of 4 digits entered")).toBeTruthy();
		},
	);
	it("starts again with a message when the second entry differs, and sends nothing", async () => {
		const create = jest.spyOn(mockClient.api.auth, "createAccount");
		await renderThemed(<PinScreen />);
		await pin("2705");
		await pin("2706");
		expect(screen.getByText("Set your PIN")).toBeTruthy();
		expect(
			screen.getByText("Those didn’t match. Set your PIN again."),
		).toBeTruthy();
		expect(create).not.toHaveBeenCalled();
	});
	it("clears the message when the user starts typing again", async () => {
		await renderThemed(<PinScreen />);
		await pin("1111");
		await fireEvent.press(screen.getByRole("button", { name: "2" }));
		expect(
			screen.queryByText("That’s too easy to guess. Try another."),
		).toBeNull();
	});
	it("goes back to the identity step", async () => {
		await renderThemed(<PinScreen />);
		await fireEvent.press(screen.getByRole("button", { name: "Back" }));
		expect(mockRouter.back).toHaveBeenCalled();
	});
});

describe("PinScreen creating the account", () => {
	it("creates one account, signs in with the token in secure storage, and opens Ready", async () => {
		const create = jest.spyOn(mockClient.api.auth, "createAccount");
		await renderThemed(<PinScreen />);
		const token = useSignup.getState().token;
		await pin("2705");
		await pin("2705");
		await waitFor(() =>
			expect(mockRouter.replace).toHaveBeenCalledWith("/ready"),
		);
		expect(create).toHaveBeenCalledTimes(1);
		expect(create).toHaveBeenCalledWith({
			token,
			pin: "2705",
			idempotencyKey: expect.any(String),
		});
		expect(useSession.getState()).toMatchObject({
			status: "signed-in",
			profile: { firstName: "Satar" },
		});
		expect(await SecureStore.getItemAsync("spark.session.token")).toMatch(
			/^mock-session-token/,
		);
		/* @info - Still held while this screen is mounted, so the gate does not redirect a signed-in user. Cleared when it closes. */
		expect(useSignup.getState().firstName).toBe("Satar");
		expect(mockRedirect).not.toHaveBeenCalled();
		await screen.unmount();
		expect(useSignup.getState()).toMatchObject({
			phone: null,
			token: null,
			firstName: null,
		});
	});
	it("uses a new idempotency key for the attempt after a refusal", async () => {
		const create = jest.spyOn(mockClient.api.auth, "createAccount");
		mockClient.controls.failNext = new ApiError("validation", undefined, {
			fields: { pin: "Pick a different PIN." },
		});
		await renderThemed(<PinScreen />);
		await pin("2705");
		await pin("2705");
		expect(await screen.findByText("Pick a different PIN.")).toBeTruthy();
		await pin("2706");
		await pin("2706");
		await waitFor(() =>
			expect(mockRouter.replace).toHaveBeenCalledWith("/ready"),
		);
		expect(create).toHaveBeenCalledTimes(2);
		expect(create.mock.calls[1][0].pin).toBe("2706");
		expect(create.mock.calls[1][0].idempotencyKey).not.toBe(
			create.mock.calls[0][0].idempotencyKey,
		);
	});
	it("forgets the first PIN after a mismatch", async () => {
		const create = jest.spyOn(mockClient.api.auth, "createAccount");
		await renderThemed(<PinScreen />);
		await pin("2705");
		await pin("2706");
		expect(
			await screen.findByText("Those didn’t match. Set your PIN again."),
		).toBeTruthy();
		await pin("2706");
		await pin("2706");
		await waitFor(() =>
			expect(mockRouter.replace).toHaveBeenCalledWith("/ready"),
		);
		expect(create).toHaveBeenCalledTimes(1);
		expect(create.mock.calls[0][0].pin).toBe("2706");
	});
	it("does not resubmit a PIN left over from a failed attempt when it is opened again", async () => {
		const create = jest.spyOn(mockClient.api.auth, "createAccount");
		mockClient.controls.timeoutNext = true;
		await renderThemed(<PinScreen />);
		await pin("2705");
		await pin("2705");
		await screen.findByRole("button", { name: "Try again" });
		await screen.unmount();
		await renderThemed(<PinScreen />);
		expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
		expect(create).toHaveBeenCalledTimes(1);
	});
	it("keeps the session token out of the session state and the signup state", async () => {
		await renderThemed(<PinScreen />);
		await pin("2705");
		await pin("2705");
		await waitFor(() => expect(mockRouter.replace).toHaveBeenCalled());
		const stored = await SecureStore.getItemAsync("spark.session.token");
		expect(stored).toMatch(/^mock-session-token/);
		expect(JSON.stringify(useSession.getState())).not.toContain(stored);
		expect(JSON.stringify(useSignup.getState())).not.toContain(stored);
	});
	it("does not log the PIN or put it in a route", async () => {
		const spies = (["log", "warn", "error", "info", "debug"] as const).map(
			(m) => jest.spyOn(console, m).mockImplementation(() => {}),
		);
		await renderThemed(<PinScreen />);
		await pin("2705");
		await pin("2705");
		await waitFor(() => expect(mockRouter.replace).toHaveBeenCalled());
		for (const spy of spies)
			expect(JSON.stringify(spy.mock.calls)).not.toContain("2705");
		expect(
			JSON.stringify([
				mockRouter.push.mock.calls,
				mockRouter.replace.mock.calls,
			]),
		).not.toContain("2705");
		expect(JSON.stringify(useSession.getState())).not.toContain("2705");
		expect(JSON.stringify(useSignup.getState())).not.toContain("2705");
		for (const spy of spies) spy.mockRestore();
	});
	it("says the account may exist after a timeout, and Try again reuses the key and PIN", async () => {
		const create = jest.spyOn(mockClient.api.auth, "createAccount");
		mockClient.controls.timeoutNext = true;
		await renderThemed(<PinScreen />);
		await pin("2705");
		await pin("2705");
		expect(
			await screen.findByText(
				"This is taking longer than expected. Your account may already be created. Try again and we will not make a second one.",
			),
		).toBeTruthy();
		expect(mockRouter.replace).not.toHaveBeenCalled();
		await fireEvent.press(screen.getByRole("button", { name: "Try again" }));
		await waitFor(() =>
			expect(mockRouter.replace).toHaveBeenCalledWith("/ready"),
		);
		expect(create).toHaveBeenCalledTimes(2);
		expect(create.mock.calls[1][0]).toEqual(create.mock.calls[0][0]);
	});
	it("keeps the PIN for a retry after a network failure too", async () => {
		const create = jest.spyOn(mockClient.api.auth, "createAccount");
		mockClient.controls.failNext = new ApiError("network");
		await renderThemed(<PinScreen />);
		await pin("2705");
		await pin("2705");
		expect(
			await screen.findByText(
				"No connection. Check your internet and try again.",
			),
		).toBeTruthy();
		await fireEvent.press(screen.getByRole("button", { name: "Try again" }));
		await waitFor(() =>
			expect(mockRouter.replace).toHaveBeenCalledWith("/ready"),
		);
		expect(create.mock.calls[1][0]).toEqual(create.mock.calls[0][0]);
	});
	it("drops the PIN and offers Start again when the sign-up expired", async () => {
		mockClient.controls.failNext = new ApiError(
			"rejected",
			"Your sign-up has expired. Please start again.",
		);
		await renderThemed(<PinScreen />);
		await pin("2705");
		await pin("2705");
		expect(
			await screen.findByText("Your sign-up has expired. Please start again."),
		).toBeTruthy();
		expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
		await fireEvent.press(screen.getByRole("button", { name: "Start again" }));
		expect(useSignup.getState().phone).toBeNull();
		expect(mockRouter.replace).toHaveBeenCalledWith("/phone");
	});
	it("does not sign in when the account was not created", async () => {
		mockClient.controls.failNext = new ApiError("unavailable");
		await renderThemed(<PinScreen />);
		await pin("2705");
		await pin("2705");
		await screen.findByRole("button", { name: "Try again" });
		expect(useSession.getState().status).toBe("signed-out");
		expect(await SecureStore.getItemAsync("spark.session.token")).toBeNull();
	});
});
