import { act, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Animated } from "react-native";
import { Confetti } from "./confetti";
import { renderThemed } from "./test-utils";

/* @info - In the test runtime an animation ends at once, so the burst is held open here and ended by hand. */
let reduceSpy: jest.SpyInstance;
let timingSpy: jest.SpyInstance;
let end: (r: { finished: boolean }) => void = () => undefined;
const stop = jest.fn();
beforeEach(() => {
	stop.mockClear();
	end = () => undefined;
	reduceSpy = jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled");
	timingSpy = jest.spyOn(Animated, "timing").mockImplementation(
		() =>
			({
				start: (cb?: (r: { finished: boolean }) => void) => {
					if (cb) end = cb;
				},
				stop,
			}) as unknown as Animated.CompositeAnimation,
	);
});
afterEach(() => {
	reduceSpy.mockRestore();
	timingSpy.mockRestore();
});

describe("Confetti", () => {
	it("drops the pieces asked for", async () => {
		reduceSpy.mockResolvedValue(false);
		await renderThemed(<Confetti count={12} />);
		expect(
			await screen.findAllByTestId("confetti-piece", {
				includeHiddenElements: true,
			}),
		).toHaveLength(12);
	});

	it("shows nothing at all when reduce motion is on", async () => {
		reduceSpy.mockResolvedValue(true);
		await renderThemed(<Confetti count={12} />);
		await act(async () => {});
		expect(
			screen.queryByTestId("confetti", { includeHiddenElements: true }),
		).toBeNull();
	});

	it("shows nothing while the reduce motion answer is not known yet", async () => {
		reduceSpy.mockReturnValue(new Promise(() => undefined));
		await renderThemed(<Confetti count={12} />);
		expect(
			screen.queryByTestId("confetti", { includeHiddenElements: true }),
		).toBeNull();
	});

	it("ignores touches and is hidden from screen readers", async () => {
		reduceSpy.mockResolvedValue(false);
		await renderThemed(<Confetti count={3} />);
		const layer = await screen.findByTestId("confetti", {
			includeHiddenElements: true,
		});
		expect(layer.props.pointerEvents).toBe("none");
		expect(layer.props.accessibilityElementsHidden).toBe(true);
		expect(layer.props.importantForAccessibility).toBe("no-hide-descendants");
	});

	it("removes itself when the burst is over", async () => {
		reduceSpy.mockResolvedValue(false);
		await renderThemed(<Confetti count={6} />);
		await screen.findByTestId("confetti", { includeHiddenElements: true });
		await act(async () => {
			end({ finished: true });
		});
		expect(
			screen.queryByTestId("confetti", { includeHiddenElements: true }),
		).toBeNull();
	});

	it("keeps going if the run was only interrupted", async () => {
		reduceSpy.mockResolvedValue(false);
		await renderThemed(<Confetti count={6} />);
		await screen.findByTestId("confetti", { includeHiddenElements: true });
		await act(async () => {
			end({ finished: false });
		});
		expect(
			screen.getByTestId("confetti", { includeHiddenElements: true }),
		).toBeTruthy();
	});

	it("stops the animation when it is taken off the screen", async () => {
		reduceSpy.mockResolvedValue(false);
		const view = await renderThemed(<Confetti count={6} />);
		await screen.findByTestId("confetti", { includeHiddenElements: true });
		await view.unmount();
		expect(stop).toHaveBeenCalled();
	});
});
