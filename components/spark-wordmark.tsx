import { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import {
	BOLT_CENTER,
	BOLT_PATH,
	LEFT_PATHS,
	RIGHT_PATH,
	VIEWBOX,
} from "./spark-wordmark-paths";

type Props = {
	color: string;
	/** Bolt colour when it should differ from the letters. */
	boltColor?: string;
	width?: number;
	animate?: boolean;
	/** Rocks only the bolt, over and over. For loading screens. Still when `still` is set. */
	wobble?: boolean;
	still?: boolean;
	onDone?: () => void;
};

// Timings and offsets come from the design canvas splash (units are viewBox px).
const BOLT_DELAY = 360;
const BOLT_DURATION = 590;
const LETTERS_DELAY = 420;
const LETTERS_DURATION = 500;
const BOLT_START = { x: -209, scale: 1.45 };
const LETTER_SLIDE = 70;

export function SparkWordmark({
	color,
	boltColor,
	width = 228,
	animate = true,
	wobble = false,
	still = false,
	onDone,
}: Props) {
	const k = width / VIEWBOX.width;
	const height = VIEWBOX.height * k;
	const bolt = useRef(new Animated.Value(animate ? 0 : 1)).current;
	const letters = useRef(new Animated.Value(animate ? 0 : 1)).current;
	const rock = useRef(new Animated.Value(0)).current;
	useEffect(() => {
		if (!wobble || still) {
			rock.setValue(0);
			return;
		}
		const swing = (to: number, ms: number) =>
			Animated.timing(rock, {
				toValue: to,
				duration: ms,
				easing: Easing.inOut(Easing.sin),
				useNativeDriver: true,
			});
		const loop = Animated.loop(
			Animated.sequence([swing(1, 260), swing(-1, 520), swing(0, 260)]),
		);
		loop.start();
		return () => loop.stop();
	}, [wobble, still, rock]);
	const done = useRef(onDone);
	done.current = onDone;

	useEffect(() => {
		if (!animate) {
			done.current?.();
			return;
		}
		const run = Animated.parallel([
			Animated.timing(bolt, {
				toValue: 1,
				delay: BOLT_DELAY,
				duration: BOLT_DURATION,
				easing: Easing.bezier(0.3, 0, 0.1, 1),
				useNativeDriver: true,
			}),
			Animated.timing(letters, {
				toValue: 1,
				delay: LETTERS_DELAY,
				duration: LETTERS_DURATION,
				easing: Easing.bezier(0.2, 0.7, 0.2, 1),
				useNativeDriver: true,
			}),
		]);
		run.start(({ finished }) => finished && done.current?.());
		return () => run.stop();
	}, [animate, bolt, letters]);

	// RN scales around the view center, so shift to the bolt's center and back.
	const cx = BOLT_CENTER.x * k - width / 2;
	const cy = BOLT_CENTER.y * k - height / 2;
	const boltStyle = {
		transform: [
			{
				translateX: bolt.interpolate({
					inputRange: [0, 1],
					outputRange: [BOLT_START.x * k, 0],
				}),
			},
			{ translateX: cx },
			{ translateY: cy },
			{
				scale: bolt.interpolate({
					inputRange: [0, 1],
					outputRange: [BOLT_START.scale, 1],
				}),
			},
			{
				rotate: rock.interpolate({
					inputRange: [-1, 1],
					outputRange: ["-16deg", "16deg"],
				}),
			},
			{ translateX: -cx },
			{ translateY: -cy },
		],
	};
	const slide = (from: number) => ({
		opacity: letters,
		transform: [
			{
				translateX: letters.interpolate({
					inputRange: [0, 1],
					outputRange: [from * k, 0],
				}),
			},
		],
	});

	const layer = (d: string[], style: object, key: string, fill = color) => (
		<Animated.View key={key} style={[StyleSheet.absoluteFill, style]}>
			<Svg
				width={width}
				height={height}
				viewBox={`0 0 ${VIEWBOX.width} ${VIEWBOX.height}`}
			>
				{d.map((p) => (
					<Path key={p} d={p} fill={fill} />
				))}
			</Svg>
		</Animated.View>
	);

	return (
		<View
			style={{ width, height }}
			accessible
			accessibilityRole="image"
			accessibilityLabel="Spark"
		>
			{layer(LEFT_PATHS, slide(LETTER_SLIDE), "left")}
			{layer([BOLT_PATH], boltStyle, "bolt", boltColor ?? color)}
			{layer([RIGHT_PATH], slide(-LETTER_SLIDE), "right")}
		</View>
	);
}
