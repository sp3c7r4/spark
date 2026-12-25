import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

/** The device reduce-motion setting. `null` until the first answer, so callers can wait instead of starting motion. */
export function useReduceMotion(): boolean | null {
	const [reduce, setReduce] = useState<boolean | null>(null);
	useEffect(() => {
		let alive = true;
		AccessibilityInfo.isReduceMotionEnabled().then(
			(v) => alive && setReduce(v),
		);
		const sub = AccessibilityInfo.addEventListener(
			"reduceMotionChanged",
			setReduce,
		);
		return () => {
			alive = false;
			sub.remove();
		};
	}, []);
	return reduce;
}
