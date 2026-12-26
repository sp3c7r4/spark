import AsyncStorage from "@react-native-async-storage/async-storage";
import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import * as SecureStore from "expo-secure-store";
import { ApiError } from "../../services/api/errors";
import { createMockApi } from "../../services/api/mock";
import { useSession } from "../../stores/session";
import { renderThemed } from "../ui/test-utils";
import { LoginScreen } from "./login-screen";

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };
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

beforeEach(async () => {
	jest.useFakeTimers({ advanceTimers: true });
	mockClient = createMockApi({ delayMs: 0 });
	await AsyncStorage.clear();
	await SecureStore.setItemAsync("spark.session.token", "stored-token");
	await SecureStore.setItemAsync("spark.session.name", "Satar");
	useSession.setState(useSession.getInitialState());
	await useSession.getState().restore();
	for (const fn of [mockRouter.push, mockRouter.replace, mockRedirect])
		fn.mockClear();
});
afterEach(() => jest.useRealTimers());

async function pin(digits: string) {
	for (const d of digits)
		await fireEvent.press(screen.getByRole("button", { name: d }));
	await act(async () => {
		jest.advanceTimersByTime(300);
	});
}

describe("Log in loading", () => {
	it("shows the Spark loader while the server checks the PIN, then hides it", async () => {
		let release: () => void = () => undefined;
		const real = mockClient.api.auth.unlock;
		mockClient.api.auth.unlock = (r) =>
			new Promise((resolve, reject) => {
				release = () => real(r).then(resolve, reject);
			});
		await renderThemed(<LoginScreen />);
		expect(screen.queryByTestId("spark-loading")).toBeNull();
		await pin("4829");
		expect(await screen.findByTestId("spark-loading")).toBeTruthy();
		expect(screen.getByLabelText("Signing you in")).toBeTruthy();
		await act(async () => release());
		await waitFor(() => expect(useSession.getState().status).toBe("signed-in"));
	});

	it("hides the loader again after a wrong PIN", async () => {
		await renderThemed(<LoginScreen />);
		await pin("1111");
		await screen.findByText(/tries left|try left/i);
		expect(screen.queryByTestId("spark-loading")).toBeNull();
	});
});

describe("Log in screen", () => {
	it("greets the remembered user", async () => {
		await renderThemed(<LoginScreen />);
		expect(screen.getByText(/Welcome back, Satar/)).toBeTruthy();
		expect(screen.getByText(/Not Satar\?/)).toBeTruthy();
	});
	it("sends anyone not remembered to Welcome", async () => {
		useSession.setState({ status: "signed-out", firstName: null });
		await renderThemed(<LoginScreen />);
		expect(mockRedirect).toHaveBeenCalledWith("/welcome");
		expect(screen.queryByText(/Enter your PIN/)).toBeNull();
	});
	it("signs in on the right PIN and opens Home", async () => {
		await renderThemed(<LoginScreen />);
		await pin("4829");
		await waitFor(() => expect(useSession.getState().status).toBe("signed-in"));
		expect(mockRouter.replace).toHaveBeenCalledWith("/");
		expect(await SecureStore.getItemAsync("spark.session.token")).toMatch(
			/^mock-session-token/,
		);
	});
	it("counts down the tries and clears the dots", async () => {
		await renderThemed(<LoginScreen />);
		await pin("1111");
		expect(await screen.findByText("Wrong PIN. 2 tries left.")).toBeTruthy();
		expect(screen.getAllByTestId("pin-dot-empty")).toHaveLength(4);
		await pin("1111");
		expect(await screen.findByText("Wrong PIN. 1 try left.")).toBeTruthy();
	});
	it("locks the pad after the third wrong PIN, even for the right one", async () => {
		const unlock = jest.spyOn(mockClient.api.auth, "unlock");
		await renderThemed(<LoginScreen />);
		await pin("1111");
		await screen.findByText("Wrong PIN. 2 tries left.");
		await pin("1111");
		await screen.findByText("Wrong PIN. 1 try left.");
		await pin("1111");
		expect(
			await screen.findByText("Too many wrong PINs. Try again in 15 minutes."),
		).toBeTruthy();
		await pin("4829");
		expect(unlock).toHaveBeenCalledTimes(3);
		expect(useSession.getState().status).toBe("locked");
		expect(mockRouter.replace).not.toHaveBeenCalledWith("/");
	});
	it("says the wait in plain words from the server's number", async () => {
		await renderThemed(<LoginScreen />);
		mockClient.controls.failNext = new ApiError("locked", undefined, {
			retryAfterSeconds: 120,
		});
		await pin("1111");
		expect(
			await screen.findByText("Too many wrong PINs. Try again in 2 minutes."),
		).toBeTruthy();
	});
	it("forgets the device when the token is gone", async () => {
		await renderThemed(<LoginScreen />);
		await SecureStore.deleteItemAsync("spark.session.token");
		await pin("1111");
		await waitFor(() => expect(mockRedirect).toHaveBeenCalledWith("/welcome"));
		expect(useSession.getState().status).toBe("signed-out");
	});
	it("shows the session-ended notice after an unauthorized reply", async () => {
		useSession.setState({ notice: "unauthorized" });
		await renderThemed(<LoginScreen />);
		expect(screen.getByText(/Your session has ended/)).toBeTruthy();
	});
	it("shows no notice when the user logged out", async () => {
		useSession.setState({ notice: "user" });
		await renderThemed(<LoginScreen />);
		expect(
			screen.queryByText(/Your session has ended|Locked after/),
		).toBeNull();
	});
	it("stays quiet while Home opens after a right PIN", async () => {
		await renderThemed(<LoginScreen />);
		await pin("4829");
		await waitFor(() => expect(useSession.getState().status).toBe("signed-in"));
		expect(mockRedirect).not.toHaveBeenCalled();
	});
	it("offers Try again on a network failure without using a try", async () => {
		await renderThemed(<LoginScreen />);
		mockClient.controls.failNext = new ApiError("network");
		await pin("1111");
		expect(
			await screen.findByText(
				"No connection. Check your internet and try again.",
			),
		).toBeTruthy();
		await fireEvent.press(screen.getByRole("button", { name: "Try again" }));
		await pin("1111");
		expect(await screen.findByText("Wrong PIN. 2 tries left.")).toBeTruthy();
	});
	it("shows why the app locked", async () => {
		useSession.setState({ notice: "inactivity" });
		await renderThemed(<LoginScreen />);
		expect(
			screen.getByText(/Locked after a period of inactivity/),
		).toBeTruthy();
	});
	it("shows no notice after a cold start", async () => {
		await renderThemed(<LoginScreen />);
		expect(screen.queryByText(/Locked after/)).toBeNull();
	});
	it("Log out forgets the device and goes to Welcome", async () => {
		await renderThemed(<LoginScreen />);
		await fireEvent.press(screen.getByRole("button", { name: "Log out" }));
		await waitFor(() => expect(mockRedirect).toHaveBeenCalledWith("/welcome"));
		expect(await SecureStore.getItemAsync("spark.session.token")).toBeNull();
		expect(await SecureStore.getItemAsync("spark.session.name")).toBeNull();
	});
	it("Forgot PIN opens the phone step", async () => {
		await renderThemed(<LoginScreen />);
		await fireEvent.press(screen.getByRole("button", { name: "Forgot PIN?" }));
		expect(mockRouter.push).toHaveBeenCalledWith("/phone");
	});
	it("keeps the PIN out of every store and storage", async () => {
		await renderThemed(<LoginScreen />);
		await pin("1111");
		await screen.findByText(/Wrong PIN/);
		expect(JSON.stringify(useSession.getState())).not.toContain("1111");
		for (const key of await AsyncStorage.getAllKeys()) {
			expect(await AsyncStorage.getItem(key)).not.toContain("1111");
		}
	});
});
