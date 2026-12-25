import { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
import { ApiError } from "../../services/api/errors";
import { createMockApi } from "../../services/api/mock";
import { useSignup } from "../../stores/signup";
import { renderThemed } from "../ui/test-utils";
import { IdentityScreen } from "./identity-screen";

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
const BVN = "22222222222";

beforeEach(async () => {
	mockClient = createMockApi({ delayMs: 0 });
	useSignup.getState().reset();
	useSignup.getState().setPhone(PHONE, "803 555 0142");
	await mockClient.api.auth.requestOtp(PHONE);
	const { token } = await mockClient.api.auth.verifyOtp({
		phone: PHONE,
		code: "123456",
	});
	useSignup.getState().setVerified(token);
	for (const fn of [
		mockRouter.push,
		mockRouter.replace,
		mockRouter.back,
		mockRedirect,
	])
		fn.mockClear();
});

const bvn = () => screen.getByLabelText("BVN");
const dob = () => screen.getByLabelText("Date of birth");
const check = () => screen.getByRole("button", { name: "Check my details" });
const fill = async (b = BVN, d = "12041995", agree = true) => {
	await fireEvent.changeText(bvn(), b);
	await fireEvent.changeText(dob(), d);
	if (agree) await fireEvent.press(screen.getByRole("checkbox"));
};

describe("IdentityScreen", () => {
	it("shows the copy from the board and the step", async () => {
		await renderThemed(<IdentityScreen />);
		expect(screen.getByText("Confirm it’s you")).toBeTruthy();
		expect(
			screen.getByText(
				"We’ll get your name from your BVN. It doesn’t let us see or touch your other bank accounts.",
			),
		).toBeTruthy();
		expect(
			screen.getByText(
				"Don’t know it? Dial *565*0# from the number linked to your BVN.",
			),
		).toBeTruthy();
		expect(
			screen.getByText("I agree to Spark using my BVN to get my details"),
		).toBeTruthy();
		expect(screen.getByText("3 of 5")).toBeTruthy();
	});
	it("sends the user to the phone step without a verified phone", async () => {
		useSignup.setState({ token: null });
		await renderThemed(<IdentityScreen />);
		expect(mockRedirect).toHaveBeenCalledWith("/phone");
	});
	it("masks the date as DD / MM / YYYY", async () => {
		await renderThemed(<IdentityScreen />);
		await fireEvent.changeText(dob(), "12041995");
		expect(dob().props.value).toBe("12 / 04 / 1995");
	});
	it("allows no more than 11 digits in the BVN", async () => {
		await renderThemed(<IdentityScreen />);
		await fireEvent.changeText(bvn(), "2222222222299");
		expect(bvn().props.value).toBe("22222222222");
	});
	it("enables the button only when everything is valid and consent is given", async () => {
		await renderThemed(<IdentityScreen />);
		expect(check()).toBeDisabled();
		await fill("2222222222", "12041995", true);
		expect(check()).toBeDisabled();
		await fireEvent.changeText(bvn(), BVN);
		expect(check()).toBeEnabled();
		await fireEvent.press(screen.getByRole("checkbox"));
		expect(check()).toBeDisabled();
	});
	it("explains a date that is not real", async () => {
		await renderThemed(<IdentityScreen />);
		await fill(BVN, "31021995");
		expect(screen.getByText("Enter a real date.")).toBeTruthy();
		expect(check()).toBeDisabled();
	});
	it("explains someone under 18", async () => {
		const year = new Date().getFullYear() - 10;
		await renderThemed(<IdentityScreen />);
		await fill(BVN, `0101${year}`);
		expect(
			screen.getByText("You must be 18 or older to open an account."),
		).toBeTruthy();
		expect(check()).toBeDisabled();
	});
	it("says nothing about the date while it is being typed", async () => {
		await renderThemed(<IdentityScreen />);
		await fireEvent.changeText(dob(), "1204");
		expect(screen.queryByText("Enter a real date.")).toBeNull();
	});
	it("checks the details once, keeps only the first name, and opens the PIN step", async () => {
		const verify = jest.spyOn(mockClient.api.auth, "verifyBvn");
		await renderThemed(<IdentityScreen />);
		await fill();
		await fireEvent.press(check());
		await fireEvent.press(check());
		await waitFor(() => expect(mockRouter.push).toHaveBeenCalledWith("/pin"));
		expect(verify).toHaveBeenCalledTimes(1);
		expect(verify).toHaveBeenCalledWith({
			token: useSignup.getState().token,
			bvn: BVN,
			dateOfBirth: "1995-04-12",
		});
		expect(useSignup.getState().firstName).toBe("Satar");
		expect(JSON.stringify(useSignup.getState())).not.toContain(BVN);
	});
	it("clears the BVN as soon as the request is sent", async () => {
		let release: (v: { firstName: string }) => void = () => {};
		jest.spyOn(mockClient.api.auth, "verifyBvn").mockImplementation(
			() =>
				new Promise((r) => {
					release = r;
				}),
		);
		await renderThemed(<IdentityScreen />);
		await fill();
		await fireEvent.press(check());
		expect(bvn().props.value).toBe("");
		await act(async () => release({ firstName: "Satar" }));
	});
	it("shows the no match message on the BVN field and leaves it empty", async () => {
		await renderThemed(<IdentityScreen />);
		await fill("11111111111");
		await fireEvent.press(check());
		expect(
			await screen.findByText(
				"We could not match these details. Check your BVN and date of birth.",
			),
		).toBeTruthy();
		expect(bvn().props.value).toBe("");
		expect(mockRouter.push).not.toHaveBeenCalled();
	});
	it("explains a lockout and disables the button", async () => {
		mockClient.controls.failNext = new ApiError("locked", undefined, {
			retryAfterSeconds: 900,
		});
		await renderThemed(<IdentityScreen />);
		await fill();
		await fireEvent.press(check());
		expect(
			await screen.findByText(
				"Too many failed checks. Try again in 15 minutes.",
			),
		).toBeTruthy();
		/* @info - Fields only: pressing the checkbox again would untick consent and disable the button for the wrong reason. */
		await fill(BVN, "12041995", false);
		expect(screen.getByRole("checkbox")).toBeChecked();
		expect(check()).toBeDisabled();
		const calls = jest.spyOn(mockClient.api.auth, "verifyBvn");
		await fireEvent.press(check());
		expect(calls).not.toHaveBeenCalled();
	});
	it("shows a plain message when the request fails", async () => {
		mockClient.controls.failNext = new ApiError("timeout");
		await renderThemed(<IdentityScreen />);
		await fill();
		await fireEvent.press(check());
		expect(
			await screen.findByText(
				"This is taking longer than expected. Please try again.",
			),
		).toBeTruthy();
	});
	it("does not log the BVN", async () => {
		const spies = (["log", "warn", "error", "info"] as const).map((m) =>
			jest.spyOn(console, m).mockImplementation(() => {}),
		);
		await renderThemed(<IdentityScreen />);
		await fill();
		await fireEvent.press(check());
		await waitFor(() => expect(mockRouter.push).toHaveBeenCalled());
		for (const spy of spies)
			expect(JSON.stringify(spy.mock.calls)).not.toContain(BVN);
		for (const spy of spies) spy.mockRestore();
	});
	it("goes back to the code step", async () => {
		await renderThemed(<IdentityScreen />);
		await fireEvent.press(screen.getByRole("button", { name: "Back" }));
		expect(mockRouter.back).toHaveBeenCalled();
	});
});
