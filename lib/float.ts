import { Easing } from "react-native";

export const FLOAT_AMPLITUDE = 6;
export const FLOAT_LEG_MS = 5000;
const CYCLE_S = (FLOAT_LEG_MS * 2) / 1000;

/* @info - Same curve as the canvas CSS `ease-in-out`. */
const ease = Easing.bezier(0.42, 0, 0.58, 1);

export type FloatPlan = {
	/** Height to start at, in points. */
	start: number;
	/** The unfinished leg of the drift the start point is in. After it the drift repeats full legs the other way. */
	first: { to: number; duration: number };
};

/**
 * The canvas drifts an element up and down 6 points over 5 seconds, easing and reversing, and gives each element a
 * negative delay so they do not move together. This works out where an element with that delay starts, and what its
 * first partial leg is.
 */
export function floatPlan(offsetSeconds: number): FloatPlan {
	const t = ((offsetSeconds % CYCLE_S) + CYCLE_S) % CYCLE_S;
	const rising = t < CYCLE_S / 2;
	const progress = (rising ? t : t - CYCLE_S / 2) / (CYCLE_S / 2);
	const from = rising ? -FLOAT_AMPLITUDE : FLOAT_AMPLITUDE;
	const to = -from;
	return {
		start: from + (to - from) * ease(progress),
		first: { to, duration: Math.round(FLOAT_LEG_MS * (1 - progress)) },
	};
}
