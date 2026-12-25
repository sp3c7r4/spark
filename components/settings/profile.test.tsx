import { act, fireEvent, screen } from "@testing-library/react-native";
import { ApiError } from "../../services/api";
import { createMockApi } from "../../services/api/mock";
import { useSession } from "../../stores/session";
import { renderThemed } from "../ui/test-utils";
import { ProfileScreen } from "./profile-screen";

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

const profile = {
	firstName: "Satar",
	lastName: "Sarafa",
	phone: "08035550142",
	accountState: "active" as const,
	nickname: "Satar",
	email: "satar@example.com",
};
beforeEach(() => {
	mockClient = createMockApi({ delayMs: 0 });
	useSession.setState({
		...useSession.getInitialState(),
		status: "signed-in",
		profile,
	});
	for (const fn of [mockRouter.push, mockRouter.replace, mockRouter.back])
		fn.mockClear();
});

const btn = (name: string | RegExp) => screen.getByRole("button", { name });
const type = (label: string, text: string) =>
	fireEvent.changeText(screen.getByLabelText(label), text);
const off = () =>
	btn("Save changes").props.accessibilityState.disabled as boolean;

describe("Edit profile", () => {
	it("shows what is saved, and the name and phone as read only", async () => {
		await renderThemed(<ProfileScreen />);
		expect(screen.getByLabelText("What should we call you?").props.value).toBe(
			"Satar",
		);
		expect(screen.getByLabelText("Email").props.value).toBe(
			"satar@example.com",
		);
		expect(
			screen.getByLabelText("Full name, Satar Sarafa. Cannot be changed here."),
		).toBeTruthy();
		expect(
			screen.getByLabelText(
				"Phone number, 0803 555 0142. Cannot be changed here.",
			),
		).toBeTruthy();
		expect(
			screen.getByText("This matches your BVN. Contact Help to correct it."),
		).toBeTruthy();
		expect(screen.queryByText("Change")).toBeNull();
	});

	it("falls back to the first name when there is no nickname yet", async () => {
		useSession.setState({
			profile: { ...profile, nickname: undefined, email: undefined },
		});
		await renderThemed(<ProfileScreen />);
		expect(screen.getByLabelText("What should we call you?").props.value).toBe(
			"Satar",
		);
		expect(screen.getByLabelText("Email").props.value).toBe("");
	});

	it("keeps Save off until something changes", async () => {
		await renderThemed(<ProfileScreen />);
		expect(off()).toBe(true);
		await type("What should we call you?", "Sat");
		expect(off()).toBe(false);
		await type("What should we call you?", "Satar");
		expect(off()).toBe(true);
	});

	it("keeps Save off for an empty nickname and for a bad email, and says so for the email", async () => {
		await renderThemed(<ProfileScreen />);
		await type("What should we call you?", "  ");
		expect(off()).toBe(true);
		await type("What should we call you?", "Sat");
		expect(off()).toBe(false);
		await type("Email", "not an email");
		expect(off()).toBe(true);
		expect(screen.getByText("Enter a valid email.")).toBeTruthy();
		await type("Email", "a@b");
		expect(off()).toBe(true);
	});

	it("saves, updates the session profile and says Changes saved", async () => {
		const save = jest.spyOn(mockClient.api.account, "updateProfile");
		await renderThemed(<ProfileScreen />);
		await type("What should we call you?", " Sat ");
		await type("Email", "sat@x.com");
		await fireEvent.press(btn("Save changes"));
		expect(await screen.findByText("Changes saved")).toBeTruthy();
		expect(save).toHaveBeenCalledWith({ nickname: "Sat", email: "sat@x.com" });
		expect(useSession.getState().profile).toMatchObject({
			nickname: "Sat",
			email: "sat@x.com",
			firstName: "Satar",
		});
		expect(off()).toBe(true);
	});

	it("takes the saved values from what the service returned", async () => {
		mockClient.api.account.updateProfile = async () => ({
			...profile,
			nickname: "Server Name",
			email: "s@s.co",
		});
		await renderThemed(<ProfileScreen />);
		await type("What should we call you?", "x");
		await fireEvent.press(btn("Save changes"));
		await screen.findByText("Changes saved");
		expect(screen.getByLabelText("What should we call you?").props.value).toBe(
			"Server Name",
		);
	});

	it("saves once when Save is pressed twice before the first answer", async () => {
		const real = mockClient.api.account.updateProfile;
		let release: () => void = () => undefined;
		const save = jest.fn(
			(r: { nickname: string; email: string }) =>
				new Promise((resolve) => {
					release = () => resolve(real(r));
				}),
		);
		mockClient.api.account.updateProfile = save as never;
		await renderThemed(<ProfileScreen />);
		await type("What should we call you?", "Sat");
		await fireEvent.press(btn("Save changes"));
		await fireEvent.press(btn("Save changes"));
		expect(save).toHaveBeenCalledTimes(1);
		await act(async () => {
			release();
			await new Promise((r) => setTimeout(r, 20));
		});
		expect(await screen.findByText("Changes saved")).toBeTruthy();
	});

	it("clears the message when typing again", async () => {
		await renderThemed(<ProfileScreen />);
		await type("What should we call you?", "Sat");
		await fireEvent.press(btn("Save changes"));
		await screen.findByText("Changes saved");
		await type("What should we call you?", "Sato");
		expect(screen.queryByText("Changes saved")).toBeNull();
	});

	it("keeps what was typed and says what went wrong when saving fails", async () => {
		await renderThemed(<ProfileScreen />);
		await type("What should we call you?", "Sat");
		mockClient.controls.failNext = new ApiError("network");
		await fireEvent.press(btn("Save changes"));
		expect(await screen.findByText(/No connection/)).toBeTruthy();
		expect(screen.getByLabelText("What should we call you?").props.value).toBe(
			"Sat",
		);
		expect(useSession.getState().profile?.nickname).toBe("Satar");
	});

	it("shows the service's field message", async () => {
		mockClient.api.account.updateProfile = async () => {
			throw new ApiError("validation", undefined, {
				fields: { email: "Enter a valid email." },
			});
		};
		await renderThemed(<ProfileScreen />);
		await type("What should we call you?", "Sat");
		await fireEvent.press(btn("Save changes"));
		expect(await screen.findAllByText("Enter a valid email.")).toHaveLength(1);
	});

	it("goes back, or home when there is nowhere to go", async () => {
		await renderThemed(<ProfileScreen />);
		await fireEvent.press(btn("Back"));
		expect(mockRouter.back).toHaveBeenCalled();
		mockRouter.canGoBack.mockReturnValue(false);
		await fireEvent.press(btn("Back"));
		expect(mockRouter.replace).toHaveBeenCalledWith("/");
		mockRouter.canGoBack.mockReturnValue(true);
	});
});
