import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import * as Clipboard from "expo-clipboard";
import { Animated, Share } from "react-native";
import { ApiError } from "../../services/api/errors";
import { createMockApi } from "../../services/api/mock";
import { useSession } from "../../stores/session";
import { renderThemed } from "../ui/test-utils";
import { ReadyScreen } from "./ready-screen";

const mockRouter = {
	push: jest.fn(),
	replace: jest.fn(),
	back: jest.fn(),
	canGoBack: jest.fn(() => true),
};
jest.mock("expo-router", () => ({ useRouter: () => mockRouter }));
jest.mock("expo-clipboard", () => ({
	setStringAsync: jest.fn(async () => true),
}));

let mockClient = createMockApi({ delayMs: 0 });
jest.mock("../../services/api", () => ({
	...jest.requireActual("../../services/api"),
	getApi: () => mockClient.api,
}));

beforeEach(() => {
	// An animation ends at once in tests, so the confetti is held open here.
	jest.spyOn(Animated, "timing").mockImplementation(
		() =>
			({
				start: () => undefined,
				stop: () => undefined,
				reset: () => undefined,
				_isUsingNativeDriver: () => false,
			}) as unknown as Animated.CompositeAnimation,
	);
	mockClient = createMockApi({ delayMs: 0 });
	useSession.setState({
		status: "signed-in",
		profile: {
			firstName: "Satar",
			lastName: "Sarafa",
			phone: "08035550142",
			accountState: "active",
		},
	});
	mockRouter.replace.mockClear();
	(Clipboard.setStringAsync as jest.Mock).mockClear();
});

afterEach(() => {
	jest.restoreAllMocks();
});

describe("ReadyScreen", () => {
	it("throws confetti over the card, in front of it, once the account is shown", async () => {
		let release: () => void = () => undefined;
		const real = mockClient.api.account.getDetails;
		mockClient.api.account.getDetails = () =>
			new Promise((resolve, reject) => {
				release = () => real().then(resolve, reject);
			});
		await renderThemed(<ReadyScreen />);
		expect(
			screen.queryByTestId("confetti", { includeHiddenElements: true }),
		).toBeNull();
		await act(async () => release());
		expect(
			await screen.findByTestId("confetti", { includeHiddenElements: true }),
		).toBeTruthy();
		// The burst comes after the card in the tree, so it paints on top.
		const tree = JSON.stringify(screen.toJSON());
		expect(tree.indexOf('"testID":"confetti"')).toBeGreaterThan(
			tree.indexOf("Account details"),
		);
	});

	it("has no confetti when the account could not be loaded", async () => {
		mockClient.controls.failNext = new ApiError("network");
		await renderThemed(<ReadyScreen />);
		await screen.findByText(/No connection/);
		expect(
			screen.queryByTestId("confetti", { includeHiddenElements: true }),
		).toBeNull();
	});

	it("greets the user by first name and loads the account details", async () => {
		let release: () => void = () => undefined;
		const real = mockClient.api.account.getDetails;
		mockClient.api.account.getDetails = () =>
			new Promise((resolve, reject) => {
				release = () => real().then(resolve, reject);
			});
		await renderThemed(<ReadyScreen />);
		expect(screen.getByText("You’re in, Satar")).toBeTruthy();
		expect(
			screen.getByText("This is your Spark account. Share it to get paid."),
		).toBeTruthy();
		expect(screen.getByLabelText("Loading")).toBeTruthy();
		await act(async () => release());
		expect(await screen.findByText("310 488 2651")).toBeTruthy();
		expect(screen.getByText("Paga")).toBeTruthy();
		expect(screen.getByText("Satar Sarafa")).toBeTruthy();
		expect(screen.getByText("5 of 5")).toBeTruthy();
	});
	it("has no back button, because the account already exists", async () => {
		await renderThemed(<ReadyScreen />);
		await screen.findByText("310 488 2651");
		expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
	});
	it("copies the plain number and then reads Copied", async () => {
		await renderThemed(<ReadyScreen />);
		await screen.findByText("310 488 2651");
		await fireEvent.press(screen.getByRole("button", { name: "Copy" }));
		await waitFor(() =>
			expect(Clipboard.setStringAsync).toHaveBeenCalledWith("3104882651"),
		);
		expect(await screen.findByRole("button", { name: "Copied" })).toBeTruthy();
	});
	it("opens the share sheet with name, bank and number", async () => {
		const share = jest.spyOn(Share, "share").mockResolvedValue({
			action: "dismissedAction",
			activityType: undefined,
		});
		await renderThemed(<ReadyScreen />);
		await screen.findByText("310 488 2651");
		await fireEvent.press(screen.getByRole("button", { name: "Share" }));
		expect(share).toHaveBeenCalledTimes(1);
		const message = (share.mock.calls[0][0] as { message: string }).message;
		expect(message).toContain("Satar Sarafa");
		expect(message).toContain("Paga");
		expect(message).toContain("3104882651");
	});
	it("opens Home", async () => {
		await renderThemed(<ReadyScreen />);
		await fireEvent.press(screen.getByRole("button", { name: "Go to Home" }));
		expect(mockRouter.replace).toHaveBeenCalledWith("/");
	});
	it("shows an error with Try again when the details fail, and Go to Home still works", async () => {
		mockClient.controls.failNext = new ApiError("network");
		await renderThemed(<ReadyScreen />);
		expect(
			await screen.findByText(
				"No connection. Check your internet and try again.",
			),
		).toBeTruthy();
		await fireEvent.press(screen.getByRole("button", { name: "Go to Home" }));
		expect(mockRouter.replace).toHaveBeenCalledWith("/");
		await act(async () => {
			await fireEvent.press(screen.getByRole("button", { name: "Try again" }));
		});
		expect(await screen.findByText("310 488 2651")).toBeTruthy();
	});
});
