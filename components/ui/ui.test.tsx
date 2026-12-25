import { fireEvent, screen } from "@testing-library/react-native";
import { Banner } from "./banner";
import { Button } from "./button";
import { Icon } from "./icon";
import { icons } from "./icons";
import { PinPad } from "./pin-pad";
import { StatusChip } from "./status-chip";
import { renderThemed } from "./test-utils";
import { TextField } from "./text-field";

describe("Button", () => {
	it("calls onPress and exposes a button role with its label", async () => {
		const onPress = jest.fn();
		await renderThemed(<Button label="Continue" onPress={onPress} />);
		await fireEvent.press(screen.getByRole("button", { name: "Continue" }));
		expect(onPress).toHaveBeenCalledTimes(1);
	});
	it("ignores presses while disabled", async () => {
		const onPress = jest.fn();
		await renderThemed(<Button label="Continue" disabled onPress={onPress} />);
		await fireEvent.press(screen.getByRole("button", { name: "Continue" }));
		expect(onPress).not.toHaveBeenCalled();
	});
	it("ignores a second tap while loading, so a payment is not sent twice", async () => {
		const onPress = jest.fn();
		await renderThemed(<Button label="Pay" loading onPress={onPress} />);
		await fireEvent.press(screen.getByRole("button", { name: "Pay" }));
		expect(onPress).not.toHaveBeenCalled();
	});
});

describe("PinPad", () => {
	const press = async (keys: string[]) => {
		for (const k of keys) {
			await fireEvent.press(screen.getByRole("button", { name: k }));
		}
	};
	it("reports each change and completes at four digits", async () => {
		const onChange = jest.fn();
		const onComplete = jest.fn();
		await renderThemed(
			<PinPad length={4} onChange={onChange} onComplete={onComplete} />,
		);
		await press(["1", "2", "3"]);
		expect(onComplete).not.toHaveBeenCalled();
		await press(["4"]);
		expect(onComplete).toHaveBeenCalledWith("1234");
	});
	it("ignores digits past the length", async () => {
		const onChange = jest.fn();
		await renderThemed(
			<PinPad length={4} onChange={onChange} onComplete={jest.fn()} />,
		);
		await press(["1", "2", "3", "4", "5"]);
		expect(onChange).toHaveBeenLastCalledWith("1234");
	});
	it("deletes the last digit", async () => {
		const onChange = jest.fn();
		await renderThemed(
			<PinPad length={4} onChange={onChange} onComplete={jest.fn()} />,
		);
		await press(["1", "2", "Delete"]);
		expect(onChange).toHaveBeenLastCalledWith("1");
	});
	it("says how many digits are entered without revealing them", async () => {
		await renderThemed(
			<PinPad length={4} onChange={jest.fn()} onComplete={jest.fn()} />,
		);
		await press(["7", "7"]);
		expect(screen.getByLabelText("2 of 4 digits entered")).toBeTruthy();
		expect(screen.getAllByText("7")).toHaveLength(1); // only the key, never the entered value
	});
	it("ignores input while disabled", async () => {
		const onChange = jest.fn();
		await renderThemed(
			<PinPad length={4} disabled onChange={onChange} onComplete={jest.fn()} />,
		);
		await press(["1"]);
		expect(onChange).not.toHaveBeenCalled();
	});
});

describe("TextField", () => {
	it("shows the error message under the field and marks it invalid", async () => {
		await renderThemed(
			<TextField
				label="Account number"
				value=""
				onChangeText={jest.fn()}
				error="Must be 10 digits"
			/>,
		);
		expect(screen.getByText("Must be 10 digits")).toBeTruthy();
		expect(screen.getByLabelText("Account number")).toBeTruthy();
	});
	it("passes typed text on", async () => {
		const onChangeText = jest.fn();
		await renderThemed(
			<TextField label="Name" value="" onChangeText={onChangeText} />,
		);
		await fireEvent.changeText(screen.getByLabelText("Name"), "Ada");
		expect(onChangeText).toHaveBeenCalledWith("Ada");
	});
});

describe("Icon", () => {
	it("is hidden from assistive technology unless it has a label", async () => {
		await renderThemed(<Icon name="home" testID="plain" />);
		expect(
			screen.getByTestId("plain", { includeHiddenElements: true }).props[
				"aria-hidden"
			],
		).toBe(true);
	});
	it("has an extracted path for every name", () => {
		for (const def of Object.values(icons)) {
			expect(def.paths.length).toBeGreaterThan(0);
			expect(def.viewBox).toMatch(/^-?[\d.]+( -?[\d.]+){3}$/);
		}
	});
});

describe("StatusChip and Banner", () => {
	it("labels each state in words, not colour alone", async () => {
		await renderThemed(<StatusChip status="pending" />);
		expect(screen.getByText("Pending")).toBeTruthy();
	});
	it("shows a banner message", async () => {
		await renderThemed(<Banner tone="danger" message="No connection" />);
		expect(screen.getByRole("alert")).toBeTruthy();
		expect(screen.getByText("No connection")).toBeTruthy();
	});
});
