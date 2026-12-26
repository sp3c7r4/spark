import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { ApiError } from "../../services/api";
import { createMockApi } from "../../services/api/mock";
import { unreadCount, useNotifications } from "../../stores/notifications";
import { renderThemed } from "../ui/test-utils";
import { NotificationsScreen } from "./notifications-screen";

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
	jest.useFakeTimers({
		advanceTimers: true,
		now: new Date(2026, 11, 26, 12, 0),
	});
	mockClient = createMockApi({ delayMs: 0 });
	useNotifications.getState().reset();
	for (const fn of [mockRouter.push, mockRouter.replace, mockRouter.back])
		fn.mockClear();
	mockRouter.canGoBack.mockReturnValue(true);
});
afterEach(() => jest.useRealTimers());

async function ready() {
	await renderThemed(<NotificationsScreen />);
	await screen.findByText("Your Spark account is ready");
}

describe("Notifications list", () => {
	it("groups by day, newest first", async () => {
		await ready();
		const headings = screen.getAllByRole("header").map((h) => h.props.children);
		expect(headings).toEqual([
			"Notifications",
			"Today",
			"Yesterday",
			"Wednesday, 23 December",
		]);
		expect(screen.getByText("Chidi Okafor sent you ₦25,000")).toBeTruthy();
		expect(screen.getByText("₦7,000 to Kelechi Obi failed")).toBeTruthy();
	});

	it("shows a yellow dot only on unread rows", async () => {
		await ready();
		expect(screen.getAllByLabelText("Unread")).toHaveLength(3);
	});

	it("shows the time of each row", async () => {
		await ready();
		expect(screen.getByText("7:48 PM")).toBeTruthy();
	});

	it("reads an unread row out as unread", async () => {
		await ready();
		expect(
			screen.getByRole("button", { name: /^Unread\. New phone logged in\./ }),
		).toBeTruthy();
		expect(
			screen.getByRole("button", {
				name: /^Your electricity token is ready\./,
			}),
		).toBeTruthy();
	});
});

describe("Notifications actions", () => {
	it("marks a row read and opens its target", async () => {
		await ready();
		await fireEvent.press(
			screen.getByRole("button", { name: /Chidi Okafor sent you/ }),
		);
		expect(mockRouter.push).toHaveBeenCalledWith("/transaction/tx-1");
		expect(screen.getAllByLabelText("Unread")).toHaveLength(2);
		expect(unreadCount(useNotifications.getState())).toBe(2);
		await waitFor(async () =>
			expect((await mockClient.api.notifications.list())[0]?.read).toBe(true),
		);
	});

	it.each([
		["New phone logged in", "/settings"],
		["Your Spark account is ready", "/receive"],
	])("%s opens %s", async (title, path) => {
		await ready();
		await fireEvent.press(
			screen.getByRole("button", { name: new RegExp(title) }),
		);
		expect(mockRouter.push).toHaveBeenCalledWith(path);
	});

	it("marks everything read and then hides the button", async () => {
		await ready();
		await fireEvent.press(
			screen.getByRole("button", { name: "Mark all read" }),
		);
		expect(screen.queryAllByLabelText("Unread")).toHaveLength(0);
		expect(screen.queryByRole("button", { name: "Mark all read" })).toBeNull();
		await waitFor(async () =>
			expect(
				(await mockClient.api.notifications.list()).every((n) => n.read),
			).toBe(true),
		);
	});

	it("goes back, or home when there is nowhere to go back to", async () => {
		await ready();
		await fireEvent.press(screen.getByRole("button", { name: "Back" }));
		expect(mockRouter.back).toHaveBeenCalled();
		mockRouter.canGoBack.mockReturnValue(false);
		await fireEvent.press(screen.getByRole("button", { name: "Back" }));
		expect(mockRouter.replace).toHaveBeenCalledWith("/");
	});
});

describe("Notifications states", () => {
	it("shows placeholders while loading", async () => {
		mockClient = createMockApi({ delayMs: 200 });
		await renderThemed(<NotificationsScreen />);
		expect(screen.getByTestId("notifications-loading")).toBeTruthy();
		await screen.findByText("Your Spark account is ready");
	});

	it("shows the empty state without Mark all read", async () => {
		mockClient.api.notifications.list = async () => [];
		await renderThemed(<NotificationsScreen />);
		expect(await screen.findByText("Nothing yet")).toBeTruthy();
		expect(
			screen.getByText(
				"When money comes in or your account needs you, you’ll see it here.",
			),
		).toBeTruthy();
		expect(screen.queryByRole("button", { name: "Mark all read" })).toBeNull();
	});

	it("explains a failure and loads again", async () => {
		mockClient.controls.failNext = new ApiError("network");
		await renderThemed(<NotificationsScreen />);
		expect(await screen.findByText(/No connection/)).toBeTruthy();
		await fireEvent.press(screen.getByRole("button", { name: "Try again" }));
		expect(await screen.findByText("Your Spark account is ready")).toBeTruthy();
	});
});

describe("Notifications with a long list", () => {
	it("draws 30 first and 30 more on Show more", async () => {
		const base = await mockClient.api.notifications.list();
		const many = Array.from({ length: 200 }, (_, i) => ({
			...(base[i % base.length] as (typeof base)[number]),
			id: `n${i}`,
		}));
		mockClient.api.notifications.list = async () => many;
		await renderThemed(<NotificationsScreen />);
		await screen.findByText("Show more");
		const rows = () =>
			screen.getAllByRole("button", { name: /\d:\d\d/ }).length;
		expect(rows()).toBe(30);
		await fireEvent.press(screen.getByText("Show more"));
		expect(rows()).toBe(60);
	});
});
