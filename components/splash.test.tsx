import { act, render } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";
import Splash from "../app/(auth)/splash";
import { useSession } from "../stores/session";

const mockReplace = jest.fn();
jest.mock("expo-router", () => ({
	useRouter: () => ({ replace: mockReplace }),
}));
jest.mock("expo-status-bar", () => ({ StatusBar: () => null }));

let mockDone: (() => void) | undefined;
jest.mock("./spark-wordmark", () => ({
	SparkWordmark: ({ onDone }: { onDone?: () => void }) => {
		mockDone = onDone;
		return null;
	},
}));

beforeEach(() => {
	jest.useFakeTimers({ advanceTimers: true });
	mockReplace.mockClear();
	jest
		.spyOn(AccessibilityInfo, "isReduceMotionEnabled")
		.mockResolvedValue(true);
});
afterEach(() => {
	jest.useRealTimers();
	useSession.setState(useSession.getInitialState());
});

async function finish() {
	await render(<Splash />);
	await act(async () => {});
	await act(async () => mockDone?.());
	await act(async () => {
		jest.advanceTimersByTime(1000);
	});
}

describe("Splash", () => {
	it("opens Log in when the device remembers a user", async () => {
		useSession.setState({ status: "locked", firstName: "Satar" });
		await finish();
		expect(mockReplace).toHaveBeenCalledWith("/login");
	});
	it("opens Welcome when nobody is remembered", async () => {
		await finish();
		expect(mockReplace).toHaveBeenCalledWith("/welcome");
	});
});
