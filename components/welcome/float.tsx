import { type ReactNode, useEffect, useRef } from "react";
import { Animated, Easing, type StyleProp, type ViewStyle } from "react-native";
import { FLOAT_AMPLITUDE, FLOAT_LEG_MS, floatPlan } from "../../lib/float";
import { useReduceMotion } from "../../lib/use-reduce-motion";

type Props = {
	offset: number;
	style?: StyleProp<ViewStyle>;
	children: ReactNode;
};

const EASE = Easing.bezier(0.42, 0, 0.58, 1);

/* @info - Drifts its child up and down like the canvas. Nothing runs, and the child sits at rest, while reduce motion is on or still unknown. */
export function Float({ offset, style, children }: Props) {
	const y = useRef(new Animated.Value(0)).current;
	const reduce = useReduceMotion();

	useEffect(() => {
		if (reduce !== false) {
			y.setValue(0);
			return;
		}
		const plan = floatPlan(offset);
		const leg = (toValue: number, duration: number) =>
			Animated.timing(y, {
				toValue,
				duration,
				easing: EASE,
				useNativeDriver: true,
			});
		const back = -plan.first.to;
		y.setValue(plan.start);
		const run = Animated.sequence([
			leg(plan.first.to, plan.first.duration),
			Animated.loop(
				Animated.sequence([
					leg(back, FLOAT_LEG_MS),
					leg(plan.first.to, FLOAT_LEG_MS),
				]),
			),
		]);
		run.start();
		return () => run.stop();
	}, [reduce, offset, y]);

	return (
		<Animated.View style={[style, { transform: [{ translateY: y }] }]}>
			{children}
		</Animated.View>
	);
}

export { FLOAT_AMPLITUDE };
