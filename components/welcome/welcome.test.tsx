import { act, fireEvent, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Animated, View } from "react-native";
import { useSettings } from "../../stores/settings";
import { renderThemed } from "../ui/test-utils";
import { Float } from "./float";
import { WelcomeScreen } from "./welcome-screen";

const mockPush = jest.fn();
jest.mock("expo-router", () => ({ useRouter: () => ({ push: mockPush }) }));

beforeEach(() => {
	mockPush.mockClear();
	useSettings.setState({ themeMode: "light" });
});

describe("WelcomeScreen", () => {
	it("shows the headline, the promise line and the wordmark", async () => {
		await renderThemed(<WelcomeScreen />);
		expect(screen.getByText(/Say it\. Check it\./)).toBeTruthy();
		expect(screen.getByText(/It’s paid\./)).toBeTruthy();
		expect(
			screen.getByText(
				"Pay by chat, voice or photo. No money moves until you approve.",
			),
		).toBeTruthy();
		expect(screen.getByLabelText("Spark")).toBeTruthy();
	});
	it("opens the phone screen from Create account and Log in from Log in", async () => {
		await renderThemed(<WelcomeScreen />);
		await fireEvent.press(
			screen.getByRole("button", { name: "Create account" }),
		);
		expect(mockPush).toHaveBeenLastCalledWith("/phone");
		await fireEvent.press(screen.getByRole("button", { name: "Log in" }));
		expect(mockPush).toHaveBeenLastCalledWith("/login");
	});
	it("announces only the wordmark, the text and the two buttons", async () => {
		await renderThemed(<WelcomeScreen />);
		const art = screen.getByTestId("welcome-art", {
			includeHiddenElements: true,
		});
		expect(art.props.importantForAccessibility).toBe("no-hide-descendants");
		expect(art.props.accessibilityElementsHidden).toBe(true);
		expect(screen.getAllByRole("button")).toHaveLength(2);
	});
	it("uses the soft page background in light and the dark page in dark", async () => {
		await renderThemed(<WelcomeScreen />);
		expect(screen.getByTestId("welcome-screen")).toHaveStyle({
			backgroundColor: "#F4F4F1",
		});
	});
	it("follows the dark theme", async () => {
		useSettings.setState({ themeMode: "dark" });
		await renderThemed(<WelcomeScreen />);
		expect(screen.getByTestId("welcome-screen")).toHaveStyle({
			backgroundColor: "#0B0B0C",
		});
	});
	it("still shows text and buttons when an image fails to load", async () => {
		await renderThemed(<WelcomeScreen />);
		for (const image of screen.queryAllByTestId("welcome-image", {
			includeHiddenElements: true,
		})) {
			await fireEvent(image, "error", { nativeEvent: { error: "failed" } });
		}
		expect(screen.getByRole("button", { name: "Create account" })).toBeTruthy();
		expect(screen.getByText(/Say it\. Check it\./)).toBeTruthy();
	});
});

describe("Float", () => {
	it("runs the drift when reduce motion is off", async () => {
		jest
			.spyOn(AccessibilityInfo, "isReduceMotionEnabled")
			.mockResolvedValue(false);
		const timing = jest.spyOn(Animated, "timing");
		await renderThemed(
			<Float offset={1.8}>
				<View />
			</Float>,
		);
		await act(async () => {});
		expect(timing).toHaveBeenCalled();
		timing.mockRestore();
	});
	it("does not animate at all when reduce motion is on", async () => {
		jest
			.spyOn(AccessibilityInfo, "isReduceMotionEnabled")
			.mockResolvedValue(true);
		const timing = jest.spyOn(Animated, "timing");
		await renderThemed(
			<Float offset={1.8}>
				<View />
			</Float>,
		);
		await act(async () => {});
		expect(timing).not.toHaveBeenCalled();
		timing.mockRestore();
	});
});
