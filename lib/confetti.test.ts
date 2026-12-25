import { CONFETTI_COLORS, confettiPlan } from "./confetti";

describe("confettiPlan", () => {
	it("makes the number of pieces asked for", () => {
		expect(confettiPlan(36)).toHaveLength(36);
		expect(confettiPlan(5)).toHaveLength(5);
		expect(confettiPlan(0)).toHaveLength(0);
	});

	it("gives the same pieces for the same seed and others for another seed", () => {
		expect(confettiPlan(20, 3)).toEqual(confettiPlan(20, 3));
		expect(confettiPlan(20, 3)).not.toEqual(confettiPlan(20, 4));
	});

	it("keeps every piece inside its limits", () => {
		for (const p of confettiPlan(200, 11)) {
			expect(p.x).toBeGreaterThanOrEqual(0);
			expect(p.x).toBeLessThan(1);
			expect(p.start).toBeGreaterThanOrEqual(0);
			expect(p.end).toBeGreaterThan(p.start);
			expect(p.end).toBeLessThanOrEqual(1);
			expect(Math.abs(p.drift)).toBeLessThanOrEqual(60);
			expect(p.spins).toBeGreaterThanOrEqual(1);
			expect(p.spins).toBeLessThanOrEqual(3);
			expect(p.color).toBeGreaterThanOrEqual(0);
			expect(p.color).toBeLessThan(CONFETTI_COLORS);
			expect(p.width).toBeGreaterThan(0);
			expect(p.height).toBeGreaterThan(0);
		}
	});

	it("uses every colour across a normal burst", () => {
		const used = new Set(confettiPlan(36).map((p) => p.color));
		expect(used.size).toBe(CONFETTI_COLORS);
	});
});
