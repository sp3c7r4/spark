/* @info - A fixed plan for a confetti burst, made from a seed so the same seed always gives the same pieces. That keeps tests steady and the look repeatable. */

export type ConfettiPiece = {
	id: number;
	/** 0 to 1 across the screen width. */
	x: number;
	/** Where in the whole run this piece starts and ends, 0 to 1. */
	start: number;
	end: number;
	/** Sideways sway in points. */
	drift: number;
	/** Full turns while falling. */
	spins: number;
	width: number;
	height: number;
	/** Index into the colour list the component supplies. */
	color: number;
	round: boolean;
};

/** Total time of the whole burst. */
export const CONFETTI_MS = 4200;
export const CONFETTI_COLORS = 5;

function random(seed: number) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

export function confettiPlan(count = 36, seed = 7): ConfettiPiece[] {
	const next = random(seed);
	return Array.from({ length: count }, (_, id) => {
		const start = next() * 0.2;
		const length = 0.5 + next() * 0.3;
		return {
			id,
			x: next(),
			start,
			end: Math.min(1, start + length),
			drift: (next() - 0.5) * 120,
			spins: 1 + Math.floor(next() * 3),
			width: 7 + Math.round(next() * 4),
			height: 10 + Math.round(next() * 6),
			color: Math.floor(next() * CONFETTI_COLORS),
			round: next() < 0.25,
		};
	});
}
