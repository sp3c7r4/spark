import { createInactivityTimer } from "./inactivity";

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe("inactivity timer", () => {
	it("times out after the idle period", () => {
		const onTimeout = jest.fn();
		createInactivityTimer(1000, onTimeout).touch();
		jest.advanceTimersByTime(999);
		expect(onTimeout).not.toHaveBeenCalled();
		jest.advanceTimersByTime(1);
		expect(onTimeout).toHaveBeenCalledTimes(1);
	});
	it("starts again after a touch", () => {
		const onTimeout = jest.fn();
		const timer = createInactivityTimer(1000, onTimeout);
		timer.touch();
		jest.advanceTimersByTime(900);
		timer.touch();
		jest.advanceTimersByTime(900);
		expect(onTimeout).not.toHaveBeenCalled();
		jest.advanceTimersByTime(100);
		expect(onTimeout).toHaveBeenCalledTimes(1);
	});
	it("does not extend the period while the app was in the background", () => {
		const onTimeout = jest.fn();
		const timer = createInactivityTimer(1000, onTimeout);
		timer.touch();
		jest.setSystemTime(Date.now() + 5000); // timers were frozen in the background
		timer.checkNow();
		expect(onTimeout).toHaveBeenCalledTimes(1);
	});
	it("stops cleanly and never fires after stop", () => {
		const onTimeout = jest.fn();
		const timer = createInactivityTimer(1000, onTimeout);
		timer.touch();
		timer.stop();
		jest.advanceTimersByTime(5000);
		timer.checkNow();
		expect(onTimeout).not.toHaveBeenCalled();
	});
});
