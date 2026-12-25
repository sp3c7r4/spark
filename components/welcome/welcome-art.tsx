import { Image, StyleSheet, useWindowDimensions, View } from "react-native";
import { useTheme } from "../../theme";
import { Icon } from "../ui/icon";
import type { IconName } from "../ui/icons";
import { Float } from "./float";

/* @info - The artwork is drawn on the canvas's 390 by 844 stage, positions measured from the Welcome boards, so the hero and the icons keep their places around each other. */
const STAGE = { width: 390, height: 844 };
const HERO = { left: 91, top: 136, width: 208, height: 342 };

type Floater = {
	icon: IconName;
	left: number;
	top: number;
	size: number;
	rotate: number;
	offset: number;
	light: string;
	dark: string;
};

const FLOATERS: Floater[] = [
	{
		icon: "hash",
		left: 316,
		top: 168,
		size: 30,
		rotate: 14,
		offset: 1.0,
		light: "#118A4E",
		dark: "#2BC26B",
	},
	{
		icon: "phone",
		left: 74,
		top: 196,
		size: 32,
		rotate: -14,
		offset: 2.4,
		light: "#1F7AE0",
		dark: "#3B9DFF",
	},
	{
		icon: "mic",
		left: 26,
		top: 300,
		size: 30,
		rotate: -10,
		offset: 3.6,
		light: "#D92D3A",
		dark: "#FF4D55",
	},
	{
		icon: "camera",
		left: 330,
		top: 356,
		size: 30,
		rotate: 12,
		offset: 0.4,
		light: "#E8691B",
		dark: "#FF8A3D",
	},
	{
		icon: "chat",
		left: 62,
		top: 430,
		size: 30,
		rotate: -12,
		offset: 4.4,
		light: "#7C55E0",
		dark: "#B08CFF",
	},
	{
		icon: "arrow-up-right",
		left: 292,
		top: 466,
		size: 26,
		rotate: 10,
		offset: 1.8,
		light: "#0E9A9A",
		dark: "#22C7C7",
	},
];

const PATTERN = {
	light: require("../../assets/welcome/pattern-light.webp"),
	dark: require("../../assets/welcome/pattern-dark.webp"),
};
const HERO_IMAGE = require("../../assets/welcome/hero-bolt.webp");

export function WelcomeArt() {
	const { scheme } = useTheme();
	const { height } = useWindowDimensions();
	/* @info - Never scale above 1, the hero is a bitmap. On a short screen shrink from the top so it stays clear of the headline. */
	const scale = Math.min(1, height / STAGE.height);
	return (
		<View
			testID="welcome-art"
			pointerEvents="none"
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
			style={StyleSheet.absoluteFill}
		>
			<Image
				testID="welcome-image"
				source={PATTERN[scheme]}
				resizeMode="cover"
				style={StyleSheet.absoluteFill}
			/>
			<View
				style={[
					styles.stage,
					{ transform: [{ scale }], transformOrigin: "center top" },
				]}
			>
				{FLOATERS.map((f) => (
					<Float
						key={f.icon}
						offset={f.offset}
						style={{ position: "absolute", left: f.left, top: f.top }}
					>
						<View style={{ transform: [{ rotate: `${f.rotate}deg` }] }}>
							<Icon
								name={f.icon}
								size={f.size}
								tint={scheme === "dark" ? f.dark : f.light}
							/>
						</View>
					</Float>
				))}
				<Float offset={0} style={{ position: "absolute", ...HERO }}>
					<Image
						testID="welcome-image"
						source={HERO_IMAGE}
						style={{ width: HERO.width, height: HERO.height }}
					/>
				</Float>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	stage: {
		position: "absolute",
		top: 0,
		left: "50%",
		marginLeft: -STAGE.width / 2,
		width: STAGE.width,
		height: STAGE.height,
	},
});
