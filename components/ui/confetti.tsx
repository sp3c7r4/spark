import { useEffect, useMemo, useRef, useState } from "react";
import {
	Animated,
	Easing,
	StyleSheet,
	useWindowDimensions,
	View,
} from "react-native";
import { CONFETTI_MS, confettiPlan } from "../../lib/confetti";
import { useReduceMotion } from "../../lib/use-reduce-motion";
import { useTheme } from "../../theme";

/* @info - One burst of confetti that falls over the screen and is gone. One animated value drives every piece, each with its own window of time. It ignores touches, is hidden from screen readers, never starts while reduce motion is on or not yet known, and removes itself when it ends. */
export function Confetti({ count = 36 }: { count?: number }) {
	const { colors } = useTheme();
	const { height } = useWindowDimensions();
	const reduce = useReduceMotion();
	const [done, setDone] = useState(false);
	const run = useRef(new Animated.Value(0)).current;
	const pieces = useMemo(() => confettiPlan(count), [count]);
	const palette = [
		colors.accent,
		colors.text,
		colors.success,
		colors.danger,
		colors.info,
	];

	useEffect(() => {
		if (reduce !== false) return;
		const anim = Animated.timing(run, {
			toValue: 1,
			duration: CONFETTI_MS,
			easing: Easing.linear,
			useNativeDriver: true,
		});
		anim.start(({ finished }) => {
			if (finished) setDone(true);
		});
		return () => anim.stop();
	}, [reduce, run]);

	if (reduce !== false || done) return null;
	return (
		<View
			testID="confetti"
			pointerEvents="none"
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
			style={StyleSheet.absoluteFill}
		>
			{pieces.map((p) => {
				const mid = (p.start + p.end) / 2;
				const fade = p.end - (p.end - p.start) * 0.2;
				return (
					<Animated.View
						key={p.id}
						testID="confetti-piece"
						style={{
							position: "absolute",
							top: 0,
							left: `${p.x * 100}%`,
							width: p.width,
							height: p.round ? p.width : p.height,
							borderRadius: p.round ? p.width / 2 : 2,
							backgroundColor: palette[p.color % palette.length],
							opacity: run.interpolate({
								inputRange: [0, p.start, p.start + 0.02, fade, p.end, 1],
								outputRange: [0, 0, 1, 1, 0, 0],
								extrapolate: "clamp",
							}),
							transform: [
								{
									translateY: run.interpolate({
										inputRange: [0, p.start, p.end, 1],
										outputRange: [-30, -30, height + 30, height + 30],
										extrapolate: "clamp",
									}),
								},
								{
									translateX: run.interpolate({
										inputRange: [0, p.start, mid, p.end, 1],
										outputRange: [0, 0, p.drift, -p.drift / 2, -p.drift / 2],
										extrapolate: "clamp",
									}),
								},
								{
									rotate: run.interpolate({
										inputRange: [0, p.start, p.end, 1],
										outputRange: [
											"0deg",
											"0deg",
											`${p.spins * 360}deg`,
											`${p.spins * 360}deg`,
										],
										extrapolate: "clamp",
									}),
								},
							],
						}}
					/>
				);
			})}
		</View>
	);
}
