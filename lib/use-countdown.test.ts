import { act, renderHook } from "@testing-library/react-native";
import { formatClock, useCountdown } from "./use-countdown";

describe("formatClock", () => {
	it("shows minutes and two digit seconds", () => {
		expect(formatClock(60)).toBe("1:00");
		expect(formatClock(42)).toBe("0:42");
		expect(formatClock(5)).toBe("0:05");
		expect(formatClock(0)).toBe("0:00");
		expect(formatClock(-3)).toBe("0:00");
	});
});

describe("useCountdown", () => {
	beforeEach(() => jest.useFakeTimers());
	afterEach(() => jest.useRealTimers());

	it("counts down each second and then stops at zero", async () => {
		const { result } = await renderHook(() => useCountdown(3));
		expect(result.current.remaining).toBe(3);
		await act(async () => {
			jest.advanceTimersByTime(1000);
		});
		expect(result.current.remaining).toBe(2);
		await act(async () => {
			jest.advanceTimersByTime(5000);
		});
		expect(result.current.remaining).toBe(0);
	});
	it("restarts from the full time", async () => {
		const { result } = await renderHook(() => useCountdown(3));
		await act(async () => {
			jest.advanceTimersByTime(3000);
		});
		expect(result.current.remaining).toBe(0);
		await act(async () => {
			result.current.restart();
		});
		expect(result.current.remaining).toBe(3);
		await act(async () => {
			jest.advanceTimersByTime(1000);
		});
		expect(result.current.remaining).toBe(2);
	});
	it("restarts with a different time", async () => {
		const { result } = await renderHook(() => useCountdown(3));
		await act(async () => {
			result.current.restart(10);
		});
		expect(result.current.remaining).toBe(10);
		await act(async () => {
			jest.advanceTimersByTime(4000);
		});
		expect(result.current.remaining).toBe(6);
	});
	it("counts real elapsed time, so time in the background is not lost", async () => {
		const { result } = await renderHook(() => useCountdown(60));
		await act(async () => {
			jest.setSystemTime(Date.now() + 30_000);
			jest.advanceTimersByTime(1000);
		});
		expect(result.current.remaining).toBeLessThanOrEqual(30);
	});
});
