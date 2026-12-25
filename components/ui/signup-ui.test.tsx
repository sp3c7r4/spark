import { fireEvent, screen } from "@testing-library/react-native";
import { View } from "react-native";
import { Button } from "./button";
import { Checkbox } from "./checkbox";
import { CodeInput } from "./code-input";
import { PinDots } from "./pin-dots";
import { PinPad } from "./pin-pad";
import { Screen } from "./screen";
import { renderThemed } from "./test-utils";
import { TextField } from "./text-field";

describe("Screen header", () => {
	it("shows a Back button and the step label when given", async () => {
		const onBack = jest.fn();
		await renderThemed(
			<Screen onBack={onBack} stepLabel="2 of 5">
				<View />
			</Screen>,
		);
		expect(screen.getByText("2 of 5")).toBeTruthy();
		await fireEvent.press(screen.getByRole("button", { name: "Back" }));
		expect(onBack).toHaveBeenCalledTimes(1);
	});
	it("draws no header without a back action or a label", async () => {
		await renderThemed(
			<Screen>
				<View />
			</Screen>,
		);
		expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
	});
	it("uses the soft page background for the soft tone", async () => {
		await renderThemed(
			<Screen tone="soft" testID="page">
				<View />
			</Screen>,
		);
		expect(screen.getByTestId("page")).toHaveStyle({
			backgroundColor: "#F4F4F1",
		});
	});
	it("keeps the pinned footer rendered", async () => {
		await renderThemed(
			<Screen footer={<Button label="Send code" onPress={jest.fn()} />}>
				<View />
			</Screen>,
		);
		expect(screen.getByRole("button", { name: "Send code" })).toBeTruthy();
	});
});

describe("TextField prefix and fill", () => {
	it("shows a prefix that is not part of the value", async () => {
		await renderThemed(
			<TextField
				label="Phone number"
				prefix="+234"
				value="803"
				onChangeText={jest.fn()}
			/>,
		);
		expect(screen.getByText("+234")).toBeTruthy();
		expect(screen.getByLabelText("Phone number").props.value).toBe("803");
	});
	it("can use the surface fill", async () => {
		await renderThemed(
			<TextField
				label="BVN"
				fill="surface"
				testID="bvn"
				value=""
				onChangeText={jest.fn()}
			/>,
		);
		expect(screen.getByTestId("bvn-box")).toHaveStyle({
			backgroundColor: "#FFFFFF",
		});
	});
	it("keeps the subtle fill by default", async () => {
		await renderThemed(
			<TextField label="BVN" testID="bvn" value="" onChangeText={jest.fn()} />,
		);
		expect(screen.getByTestId("bvn-box")).toHaveStyle({
			backgroundColor: "#F1F1ED",
		});
	});
});

describe("Checkbox", () => {
	it("is announced as a checkbox with its state and toggles from the label", async () => {
		const onChange = jest.fn();
		await renderThemed(
			<Checkbox checked={false} onChange={onChange} label="I agree" />,
		);
		const box = screen.getByRole("checkbox", { checked: false });
		await fireEvent.press(box);
		expect(onChange).toHaveBeenCalledWith(true);
	});
	it("reports unchecking", async () => {
		const onChange = jest.fn();
		await renderThemed(
			<Checkbox checked onChange={onChange} label="I agree" />,
		);
		await fireEvent.press(screen.getByRole("checkbox", { checked: true }));
		expect(onChange).toHaveBeenCalledWith(false);
	});
});

describe("CodeInput", () => {
	const hidden = { includeHiddenElements: true };
	it("keeps only digits and no more than the cell count", async () => {
		const onChange = jest.fn();
		await renderThemed(
			<CodeInput label="6-digit code" value="" onChange={onChange} />,
		);
		await fireEvent.changeText(
			screen.getByLabelText("6-digit code"),
			"48 2a-91 77",
		);
		expect(onChange).toHaveBeenLastCalledWith("482917");
	});
	it("fills cells in order and marks the next one active", async () => {
		await renderThemed(
			<CodeInput label="6-digit code" value="482" onChange={jest.fn()} />,
		);
		expect(screen.getByTestId("code-cell-0", hidden)).toHaveTextContent("4");
		expect(screen.getByTestId("code-cell-2", hidden)).toHaveTextContent("2");
		expect(screen.getByTestId("code-cell-3", hidden)).toHaveTextContent("");
		expect(screen.getAllByTestId("code-caret", hidden)).toHaveLength(1);
	});
	it("offers the one-time-code autofill on a numeric keyboard", async () => {
		await renderThemed(
			<CodeInput label="6-digit code" value="" onChange={jest.fn()} />,
		);
		const input = screen.getByLabelText("6-digit code");
		expect(input.props.keyboardType).toBe("number-pad");
		expect(input.props.textContentType).toBe("oneTimeCode");
		expect(input.props.autoComplete).toBe("sms-otp");
		expect(input.props.maxLength).toBe(6);
	});
	it("shows no caret when full", async () => {
		await renderThemed(
			<CodeInput label="6-digit code" value="123456" onChange={jest.fn()} />,
		);
		expect(screen.queryAllByTestId("code-caret", hidden)).toHaveLength(0);
	});
});

describe("PinDots and PinPad", () => {
	it("counts digits without showing them", async () => {
		await renderThemed(<PinDots count={3} />);
		expect(screen.getByLabelText("3 of 4 digits entered")).toBeTruthy();
		expect(screen.getAllByTestId("pin-dot-filled")).toHaveLength(3);
		expect(screen.queryByText("3")).toBeNull();
	});
	it("hides the pad's own dots when asked", async () => {
		await renderThemed(
			<PinPad hideDots onChange={jest.fn()} onComplete={jest.fn()} />,
		);
		expect(screen.queryByLabelText(/digits entered/)).toBeNull();
		await fireEvent.press(screen.getByRole("button", { name: "5" }));
	});
	it("still shows the pad's own dots by default", async () => {
		await renderThemed(<PinPad onChange={jest.fn()} onComplete={jest.fn()} />);
		expect(screen.getByLabelText("0 of 4 digits entered")).toBeTruthy();
	});
});

describe("Disabled primary look", () => {
	it("draws a disabled accent button with the soft fill and does not fade it", async () => {
		await renderThemed(
			<Button
				label="Send code"
				variant="accent"
				disabled
				onPress={jest.fn()}
			/>,
		);
		expect(screen.getByRole("button", { name: "Send code" })).toHaveStyle({
			backgroundColor: "#E2E2DD",
			opacity: 1,
		});
	});
	it("keeps the accent fill when enabled", async () => {
		await renderThemed(
			<Button label="Send code" variant="accent" onPress={jest.fn()} />,
		);
		expect(screen.getByRole("button", { name: "Send code" })).toHaveStyle({
			backgroundColor: "#FDCB05",
		});
	});
});
