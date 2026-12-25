import { fireEvent, screen } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { TabBar } from "./tab-bar";
import { renderThemed } from "./test-utils";

const routes = [
	{ key: "index-1", name: "index" },
	{ key: "spark-1", name: "spark" },
	{ key: "settings-1", name: "settings" },
	{ key: "other-1", name: "somethingelse" },
];

async function setup(index = 0, prevented = false) {
	const navigateToTab = jest.fn();
	const emit = jest.fn(() => ({ defaultPrevented: prevented }));
	await renderThemed(
		<TabBar
			state={{ index, routes }}
			emitter={{ emit }}
			navigateToTab={navigateToTab}
		/>,
	);
	return { navigateToTab, emit };
}

describe("tab bar", () => {
	it("shows the three tabs by name and nothing else", async () => {
		await setup();
		for (const name of ["Home", "Spark", "Settings"]) {
			expect(screen.getByRole("tab", { name })).toBeTruthy();
		}
		expect(screen.getAllByRole("tab")).toHaveLength(3);
	});

	it("marks only the open tab as selected", async () => {
		await setup(1);
		expect(
			screen.getByRole("tab", { name: "Spark" }).props.accessibilityState,
		).toMatchObject({ selected: true });
		expect(
			screen.getByRole("tab", { name: "Home" }).props.accessibilityState,
		).toMatchObject({ selected: false });
		expect(
			screen.getByRole("tab", { name: "Settings" }).props.accessibilityState,
		).toMatchObject({ selected: false });
	});

	it("fills only the open tab with the accent colour", async () => {
		await setup(2);
		const fill = (name: string) =>
			StyleSheet.flatten(screen.getByRole("tab", { name }).props.style)
				?.backgroundColor;
		expect(fill("Settings")).toBe("#FDCB05");
		expect(fill("Home")).toBeUndefined();
	});

	it("keeps every button at least 44 points", async () => {
		await setup();
		for (const name of ["Home", "Spark", "Settings"]) {
			const style = StyleSheet.flatten(
				screen.getByRole("tab", { name }).props.style,
			);
			expect(style.width).toBeGreaterThanOrEqual(44);
			expect(style.height).toBeGreaterThanOrEqual(44);
		}
	});

	it("opens another tab when it is pressed", async () => {
		const { navigateToTab, emit } = await setup(0);
		await fireEvent.press(screen.getByRole("tab", { name: "Settings" }));
		expect(emit).toHaveBeenCalledWith(
			expect.objectContaining({ type: "tabPress", target: "settings-1" }),
		);
		expect(navigateToTab).toHaveBeenCalledWith("settings-1");
	});

	it("does nothing when the open tab is pressed", async () => {
		const { navigateToTab } = await setup(0);
		await fireEvent.press(screen.getByRole("tab", { name: "Home" }));
		expect(navigateToTab).not.toHaveBeenCalled();
	});

	it("respects a screen that cancels the press", async () => {
		const { navigateToTab } = await setup(0, true);
		await fireEvent.press(screen.getByRole("tab", { name: "Spark" }));
		expect(navigateToTab).not.toHaveBeenCalled();
	});
});
