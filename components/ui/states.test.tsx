import { fireEvent, screen } from "@testing-library/react-native";
import { isOnline } from "../../lib/use-online";
import { Row } from "./row";
import { Sheet } from "./sheet";
import { SparkLoader } from "./spark-loader";
import { EmptyView, ErrorView, LoadingView } from "./state-views";
import { renderThemed } from "./test-utils";
import { Text } from "./text";

describe("isOnline", () => {
	it("is online when connected and the internet is reachable", () => {
		expect(isOnline({ isConnected: true, isInternetReachable: true })).toBe(
			true,
		);
	});
	it("treats an unknown reachability as online, so the banner does not flash on start", () => {
		expect(isOnline({ isConnected: true, isInternetReachable: null })).toBe(
			true,
		);
	});
	it("is offline when disconnected or the internet is unreachable", () => {
		expect(isOnline({ isConnected: false, isInternetReachable: false })).toBe(
			false,
		);
		expect(isOnline({ isConnected: true, isInternetReachable: false })).toBe(
			false,
		);
	});
});

describe("state views", () => {
	it("shows an error in plain words with a Try again button", async () => {
		const onRetry = jest.fn();
		await renderThemed(
			<ErrorView
				message="No connection. Check your internet and try again."
				onRetry={onRetry}
			/>,
		);
		expect(screen.getByText(/No connection/)).toBeTruthy();
		await fireEvent.press(screen.getByRole("button", { name: "Try again" }));
		expect(onRetry).toHaveBeenCalledTimes(1);
	});
	it("shows an empty state with a title and a note", async () => {
		await renderThemed(
			<EmptyView
				title="No transactions yet"
				note="Money you send or receive shows up here."
			/>,
		);
		expect(screen.getByText("No transactions yet")).toBeTruthy();
	});
	it("announces loading to assistive technology", async () => {
		await renderThemed(<LoadingView />);
		expect(screen.getByLabelText("Loading")).toBeTruthy();
	});
});

describe("Row", () => {
	it("is a button when it has an onPress, and calls it", async () => {
		const onPress = jest.fn();
		await renderThemed(
			<Row
				title="Transfer limit"
				subtitle="₦500,000.00"
				icon="gauge"
				onPress={onPress}
			/>,
		);
		await fireEvent.press(
			screen.getByRole("button", { name: /Transfer limit/ }),
		);
		expect(onPress).toHaveBeenCalledTimes(1);
	});
	it("is plain content without onPress", async () => {
		await renderThemed(<Row title="Version" trailing="1.0.0" />);
		expect(screen.queryByRole("button")).toBeNull();
		expect(screen.getByText("1.0.0")).toBeTruthy();
	});
});

describe("Sheet", () => {
	it("shows its title and children when visible and closes from the close button", async () => {
		const onClose = jest.fn();
		await renderThemed(
			<Sheet visible title="Approve payment" onClose={onClose}>
				<Text>Body</Text>
			</Sheet>,
		);
		expect(screen.getByText("Approve payment")).toBeTruthy();
		expect(screen.getByText("Body")).toBeTruthy();
		await fireEvent.press(screen.getByRole("button", { name: "Close" }));
		expect(onClose).toHaveBeenCalledTimes(1);
	});
	it("renders nothing when not visible", async () => {
		await renderThemed(
			<Sheet visible={false} title="Hidden" onClose={jest.fn()}>
				<Text>Body</Text>
			</Sheet>,
		);
		expect(screen.queryByText("Body")).toBeNull();
	});
});

describe("SparkLoader", () => {
	it("is announced and shows the caption", async () => {
		await renderThemed(
			<SparkLoader label="Signing you in" caption="Hold on" />,
		);
		expect(screen.getByLabelText("Signing you in")).toBeTruthy();
		expect(screen.getByText("Hold on")).toBeTruthy();
		expect(screen.getByLabelText("Spark")).toBeTruthy();
	});

	it("LoadingView is the Spark loader", async () => {
		await renderThemed(<LoadingView />);
		expect(screen.getByLabelText("Loading")).toBeTruthy();
	});
});
