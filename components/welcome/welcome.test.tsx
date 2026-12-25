import { act, fireEvent, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Animated, View } from "react-native";
import { useSession } from "../../stores/session";
import { useSettings } from "../../stores/settings";
import { useSignup } from "../../stores/signup";
import { renderThemed } from "../ui/test-utils";
import { Float } from "./float";
import { WelcomeScreen } from "./welcome-screen";

const mockPush = jest.fn();
let mockOnFocus: (() => void) | null = null;
jest.mock("expo-router", () => ({
	useRouter: () => ({ push: mockPush }),
	useFocusEffect: (cb: () => void) => {
		mockOnFocus = cb;
		require("react").useEffect(cb, []);
	},
}));

beforeEach(() => {
	useSession.setState(useSession.getInitialState());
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
	it("clears any sign-up progress when it opens", async () => {
		useSignup.getState().setPhone("+2348035550142", "803 555 0142");
		useSignup.getState().setVerified("tok");
		await renderThemed(<WelcomeScreen />);
		expect(useSignup.getState()).toMatchObject({
			phone: null,
			phoneInput: "",
			token: null,
			firstName: null,
		});
	});
	it("clears sign-up progress again when it regains focus after Back", async () => {
		await renderThemed(<WelcomeScreen />);
		useSignup.getState().setPhone("+2348035550142", "803 555 0142");
		mockOnFocus?.();
		expect(useSignup.getState().phone).toBeNull();
	});
	it("opens the phone screen from Create account, and from Log in when nobody is remembered", async () => {
		await renderThemed(<WelcomeScreen />);
		await fireEvent.press(
			screen.getByRole("button", { name: "Create account" }),
		);
		expect(mockPush).toHaveBeenLastCalledWith("/phone");
		await fireEvent.press(screen.getByRole("button", { name: "Log in" }));
		expect(mockPush).toHaveBeenLastCalledWith("/phone");
	});
	it("opens Log in when a user is remembered on this device", async () => {
		useSession.setState({ status: "locked", firstName: "Satar" });
		await renderThemed(<WelcomeScreen />);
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
