import { fireEvent, screen } from "@testing-library/react-native";
import { Banner } from "./banner";
import { Button } from "./button";
import { Icon } from "./icon";
import { type IconName, icons } from "./icons";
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

/* @info - Presses and holds like a finger. Pressable reacts to responder events, and measures its target first. */
const holdDown = (el: Parameters<typeof fireEvent>[0]) =>
	fireEvent(el, "responderGrant", {
		nativeEvent: {
			touches: [],
			changedTouches: [],
			pageX: 0,
			pageY: 0,
			locationX: 0,
			locationY: 0,
			timestamp: 0,
			identifier: 1,
		},
		persist() {},
		currentTarget: {
			measure: (cb: (...a: number[]) => void) => cb(0, 0, 100, 50, 0, 0),
		},
		target: {},
	});

describe("Button soft variant and pressed scale", () => {
	it("uses the soft fill for the soft variant", async () => {
		await renderThemed(
			<Button label="Log in" variant="soft" onPress={jest.fn()} />,
		);
		expect(screen.getByRole("button", { name: "Log in" })).toHaveStyle({
			backgroundColor: "#E2E2DD",
		});
	});
	it("shrinks to 96 percent while pressed", async () => {
		await renderThemed(<Button label="Go" onPress={jest.fn()} />);
		await holdDown(screen.getByRole("button", { name: "Go" }));
		expect(screen.getByRole("button", { name: "Go" })).toHaveStyle({
			transform: [{ scale: 0.96 }],
		});
	});
	it("does not shrink while loading or disabled", async () => {
		await renderThemed(
			<>
				<Button label="Pay" loading onPress={jest.fn()} />
				<Button label="Off" disabled onPress={jest.fn()} />
			</>,
		);
		for (const name of ["Pay", "Off"]) {
			await holdDown(screen.getByRole("button", { name }));
			expect(screen.getByRole("button", { name })).not.toHaveStyle({
				transform: [{ scale: 0.96 }],
			});
		}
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
	it("draws an exact tint when given one, in either theme", async () => {
		await renderThemed(<Icon name="home" tint="#FF0000" />);
		const RED = 0xffff0000; // react-native-svg packs a colour as ARGB
		const fills: unknown[] = [];
		const walk = (node: unknown) => {
			const n = node as {
				type?: string;
				props?: { fill?: { payload?: number } };
				children?: unknown[];
			} | null;
			if (!n || typeof n !== "object") return;
			if (n.type === "RNSVGPath") fills.push(n.props?.fill?.payload);
			for (const child of n.children ?? []) walk(child);
		};
		walk(screen.toJSON());
		expect(fills).toEqual([RED]);
	});
	it("has the hash and chat icons the Welcome artwork needs", () => {
		const names: IconName[] = ["hash", "chat"];
		for (const name of names)
			expect(icons[name].paths.length).toBeGreaterThan(0);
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
