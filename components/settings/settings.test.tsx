import { fireEvent, screen } from "@testing-library/react-native";
import { ApiError } from "../../services/api";
import { createMockApi } from "../../services/api/mock";
import { useSession } from "../../stores/session";
import { renderThemed } from "../ui/test-utils";
import { SettingsScreen } from "./settings-screen";

const mockRouter = {
	push: jest.fn(),
	replace: jest.fn(),
	back: jest.fn(),
	canGoBack: jest.fn(() => true),
};
jest.mock("expo-router", () => ({
	useRouter: () => mockRouter,
	useFocusEffect: (cb: () => undefined | (() => void)) =>
		require("react").useEffect(cb, [cb]),
}));
jest.mock("expo-constants", () => ({
	__esModule: true,
	default: { expoConfig: { version: "2.3.4" } },
}));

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
	mockRouter.push.mockClear();
});

const btn = (name: string | RegExp) => screen.getByRole("button", { name });

describe("Settings", () => {
	it("shows the name, the limit from the API and the actions", async () => {
		await renderThemed(<SettingsScreen />);
		expect(screen.getByText("Settings")).toBeTruthy();
		expect(screen.getByText("Satar Sarafa")).toBeTruthy();
		expect(screen.getByText("SS")).toBeTruthy();
		expect(await screen.findByText("₦200,000 a day")).toBeTruthy();
		expect(screen.getByText("Stop all outgoing payments")).toBeTruthy();
		expect(screen.getByText("Log out")).toBeTruthy();
		expect(screen.getByText("Version 2.3.4")).toBeTruthy();
	});

	it("shows a changed limit", async () => {
		await mockClient.api.limits.set({ dailyKobo: 5_000_000, pin: "4829" });
		await renderThemed(<SettingsScreen />);
		expect(await screen.findByText("₦50,000 a day")).toBeTruthy();
	});

	it("has no Change PIN or Help row, because they have no screens yet", async () => {
		await renderThemed(<SettingsScreen />);
		expect(screen.queryByText("Change PIN")).toBeNull();
		expect(screen.queryByText("Help")).toBeNull();
	});

	it.each([
		[/Edit profile/, "/profile"],
		[/Transfer limit/, "/limit"],
		[/Freeze account/, "/freeze"],
	])("opens %s", async (name, path) => {
		await renderThemed(<SettingsScreen />);
		await fireEvent.press(btn(name));
		expect(mockRouter.push).toHaveBeenCalledWith(path);
	});

	it("says when the account is frozen", async () => {
		useSession.setState({ profile: { ...profile, accountState: "frozen" } });
		await renderThemed(<SettingsScreen />);
		expect(screen.getByText("Your account is frozen")).toBeTruthy();
		expect(screen.queryByText("Stop all outgoing payments")).toBeNull();
	});

	it("keeps the Transfer limit row and still opens it when the limit cannot be loaded", async () => {
		mockClient.controls.failNext = new ApiError("network");
		await renderThemed(<SettingsScreen />);
		await screen.findByText("Settings");
		expect(screen.queryByText(/a day/)).toBeNull();
		await fireEvent.press(btn("Transfer limit"));
		expect(mockRouter.push).toHaveBeenCalledWith("/limit");
	});

	it("logs out for good", async () => {
		await renderThemed(<SettingsScreen />);
		await fireEvent.press(btn("Log out"));
		await screen.findByText("Settings");
		expect(useSession.getState().status).toBe("signed-out");
		expect(useSession.getState().profile).toBeNull();
	});
});
