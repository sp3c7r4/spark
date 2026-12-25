import { useEffect, useRef } from "react";
import { AccessibilityInfo, Animated, type DimensionValue } from "react-native";
import { useTheme } from "../../theme";

/* @info - Pulsing placeholder for content that is loading. It stays still when the user has reduce motion on. */
export function Skeleton({
	width = "100%",
	height = 16,
}: {
	width?: DimensionValue;
	height?: number;
}) {
	const { colors, radius } = useTheme();
	const opacity = useRef(new Animated.Value(1)).current;
	useEffect(() => {
		let loop: Animated.CompositeAnimation | undefined;
		let active = true;
		AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
			if (reduce || !active) return;
			loop = Animated.loop(
				Animated.sequence([
					Animated.timing(opacity, {
						toValue: 0.5,
						duration: 700,
						useNativeDriver: true,
					}),
					Animated.timing(opacity, {
						toValue: 1,
						duration: 700,
						useNativeDriver: true,
					}),
				]),
			);
			loop.start();
		});
		return () => {
			active = false;
			loop?.stop();
		};
	}, [opacity]);
	return (
		<Animated.View
			style={{
				width,
				height,
				opacity,
				borderRadius: radius.xs,
				backgroundColor: colors.surfaceSubtle,
			}}
		/>
	);
}
