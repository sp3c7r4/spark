import { fireEvent, screen } from "@testing-library/react-native";
import { createMockApi } from "../../services/api/mock";
import { renderThemed } from "../ui/test-utils";
import { ActivityScreen } from "./activity-screen";

jest.mock("expo-router", () => ({
	useRouter: () => ({
		push: jest.fn(),
		back: jest.fn(),
		canGoBack: () => true,
	}),
}));
let mockClient = createMockApi({ delayMs: 0 });
jest.mock("../../services/api", () => ({
	...jest.requireActual("../../services/api"),
	getApi: () => mockClient.api,
}));

describe("Activity with a long history", () => {
	it("draws 30 rows first and 30 more on Show more, so it stays fast", async () => {
		mockClient = createMockApi({ delayMs: 0 });
		const base = await mockClient.api.account.getActivity();
		const many = Array.from({ length: 2000 }, (_, i) => ({
			...(base[i % base.length] as (typeof base)[number]),
			id: `x${i}`,
		}));
		mockClient.api.account.getActivity = async () => many;
		const started = Date.now();
		await renderThemed(<ActivityScreen />);
		await screen.findByText("Show more");
		const rows = () => screen.getAllByRole("button", { name: /, \S?₦/ }).length;
		expect(rows()).toBe(30);
		expect(Date.now() - started).toBeLessThan(3000);
		await fireEvent.press(screen.getByText("Show more"));
		expect(rows()).toBe(60);
	});
});
