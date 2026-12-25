import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { ApiError } from "../../services/api/errors";
import { createMockApi } from "../../services/api/mock";
import { useSignup } from "../../stores/signup";
import { renderThemed } from "../ui/test-utils";
import { PhoneScreen } from "./phone-screen";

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
	useSignup.getState().reset();
	for (const fn of [mockRouter.push, mockRouter.replace, mockRouter.back])
		fn.mockClear();
	mockRouter.canGoBack.mockReturnValue(true);
});

const type = (text: string) =>
	fireEvent.changeText(screen.getByLabelText("Phone number"), text);
const consent = () => fireEvent.press(screen.getByRole("checkbox"));
const send = () => screen.getByRole("button", { name: "Send code" });

describe("PhoneScreen", () => {
	it("asks for the phone number and shows the step", async () => {
		await renderThemed(<PhoneScreen />);
		expect(screen.getByText("What’s your phone number?")).toBeTruthy();
		expect(screen.getByText("We’ll text you a 6-digit code.")).toBeTruthy();
		expect(screen.getByText("+234")).toBeTruthy();
		expect(screen.getByText("1 of 5")).toBeTruthy();
	});
	it("starts with Send code disabled", async () => {
		await renderThemed(<PhoneScreen />);
		expect(send()).toBeDisabled();
	});
	it("groups the number as the user types and drops a leading zero", async () => {
		await renderThemed(<PhoneScreen />);
		await type("08035550142");
		expect(screen.getByLabelText("Phone number").props.value).toBe(
			"803 555 0142",
		);
	});
	it("keeps Send code disabled until the number is valid and consent is given", async () => {
		await renderThemed(<PhoneScreen />);
		await type("803 555 014");
		await consent();
		expect(send()).toBeDisabled();
		await type("1234567890");
		expect(send()).toBeDisabled();
		await type("8035550142");
		expect(send()).toBeEnabled();
		await consent();
		expect(send()).toBeDisabled();
	});
	it("requests one code and opens the code step", async () => {
		const request = jest.spyOn(mockClient.api.auth, "requestOtp");
		await renderThemed(<PhoneScreen />);
		await type("8035550142");
		await consent();
		await fireEvent.press(send());
		await waitFor(() => expect(mockRouter.push).toHaveBeenCalledWith("/otp"));
		expect(request).toHaveBeenCalledTimes(1);
		expect(request).toHaveBeenCalledWith("+2348035550142");
		expect(useSignup.getState()).toMatchObject({
			phone: "+2348035550142",
			phoneInput: "803 555 0142",
		});
	});
	it("makes one request however many times the button is pressed while it runs", async () => {
		let release: (v: { resendInSeconds: number }) => void = () => {};
		const request = jest
			.spyOn(mockClient.api.auth, "requestOtp")
			.mockImplementation(
				() =>
					new Promise((r) => {
						release = r;
					}),
			);
		await renderThemed(<PhoneScreen />);
		await type("8035550142");
		await consent();
		await fireEvent.press(send());
		await fireEvent.press(send());
		await fireEvent.press(send());
		expect(request).toHaveBeenCalledTimes(1);
		await act(async () => release({ resendInSeconds: 60 }));
		await waitFor(() => expect(mockRouter.push).toHaveBeenCalledTimes(1));
	});
	it("shows the plain message and stays put when the request fails", async () => {
		mockClient.controls.failNext = new ApiError("network");
		await renderThemed(<PhoneScreen />);
		await type("8035550142");
		await consent();
		await fireEvent.press(send());
		expect(
			await screen.findByText(
				"No connection. Check your internet and try again.",
			),
		).toBeTruthy();
		expect(mockRouter.push).not.toHaveBeenCalled();
		expect(useSignup.getState().phone).toBeNull();
		expect(send()).toBeEnabled();
	});
	it("shows a field message from the server on the number field", async () => {
		mockClient.controls.failNext = new ApiError("validation", undefined, {
			fields: { phone: "Enter a valid phone number." },
		});
		await renderThemed(<PhoneScreen />);
		await type("8035550142");
		await consent();
		await fireEvent.press(send());
		expect(await screen.findByText("Enter a valid phone number.")).toBeTruthy();
	});
	it("shows the lockout wording when too many codes were sent", async () => {
		mockClient.controls.failNext = new ApiError("locked", undefined, {
			retryAfterSeconds: 3600,
		});
		await renderThemed(<PhoneScreen />);
		await type("8035550142");
		await consent();
		await fireEvent.press(send());
		expect(
			await screen.findByText(
				"No more codes can be sent right now. Try again in 1 hour.",
			),
		).toBeTruthy();
	});
	it("fills the number again when the user comes back", async () => {
		useSignup.getState().setPhone("+2348035550142", "803 555 0142");
		await renderThemed(<PhoneScreen />);
		expect(screen.getByLabelText("Phone number").props.value).toBe(
			"803 555 0142",
		);
	});
	it("goes back to Welcome", async () => {
		await renderThemed(<PhoneScreen />);
		await fireEvent.press(screen.getByRole("button", { name: "Back" }));
		expect(mockRouter.back).toHaveBeenCalled();
	});
	it("goes to Welcome when there is nothing to go back to", async () => {
		mockRouter.canGoBack.mockReturnValue(false);
		await renderThemed(<PhoneScreen />);
		await fireEvent.press(screen.getByRole("button", { name: "Back" }));
		expect(mockRouter.replace).toHaveBeenCalledWith("/welcome");
	});
});
