import { FLOAT_AMPLITUDE, FLOAT_LEG_MS, floatPlan } from "./float";

describe("floatPlan", () => {
	it("starts at the bottom of the drift and rises for a full leg at offset 0", () => {
		const plan = floatPlan(0);
		expect(plan.start).toBeCloseTo(-FLOAT_AMPLITUDE);
		expect(plan.first).toEqual({ to: FLOAT_AMPLITUDE, duration: FLOAT_LEG_MS });
	});
	it("starts partway through the first leg for a later offset", () => {
		const plan = floatPlan(1);
		expect(plan.start).toBeGreaterThan(-FLOAT_AMPLITUDE);
		expect(plan.start).toBeLessThan(0);
		expect(plan.first).toEqual({ to: FLOAT_AMPLITUDE, duration: 4000 });
	});
	it("is at the middle halfway through a leg, rising or falling", () => {
		expect(floatPlan(2.5).start).toBeCloseTo(0);
		expect(floatPlan(2.5).first.to).toBe(FLOAT_AMPLITUDE);
		expect(floatPlan(7.5).start).toBeCloseTo(0);
		expect(floatPlan(7.5)).toMatchObject({
			first: { to: -FLOAT_AMPLITUDE, duration: 2500 },
		});
	});
	it("starts the second half at the top and falls", () => {
		const plan = floatPlan(5);
		expect(plan.start).toBeCloseTo(FLOAT_AMPLITUDE);
		expect(plan.first).toEqual({
			to: -FLOAT_AMPLITUDE,
			duration: FLOAT_LEG_MS,
		});
	});
	it("is at the same height on the way up and on the way down", () => {
		expect(floatPlan(1).start).toBeCloseTo(floatPlan(9).start);
		expect(floatPlan(1).first.to).not.toBe(floatPlan(9).first.to);
	});
	it("repeats every 10 seconds and tolerates negative offsets", () => {
		expect(floatPlan(11)).toEqual(floatPlan(1));
		expect(floatPlan(-1)).toEqual(floatPlan(9));
	});
	it("never leaves the drift range", () => {
		for (let t = 0; t < 10; t += 0.25) {
			const { start } = floatPlan(t);
			expect(Math.abs(start)).toBeLessThanOrEqual(FLOAT_AMPLITUDE + 1e-9);
		}
	});
});
