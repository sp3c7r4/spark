/* @info - Satoshi static TTFs from assets/fonts (git-ignored, see docs/FONTS.md). Passed to useFonts. If loading fails the app keeps the system sans-serif. */
export const fontAssets = {
	Satoshi_Regular: require("../assets/fonts/Satoshi-Regular.ttf"),
	Satoshi_Medium: require("../assets/fonts/Satoshi-Medium.ttf"),
	Satoshi_Bold: require("../assets/fonts/Satoshi-Bold.ttf"),
	Satoshi_Black: require("../assets/fonts/Satoshi-Black.ttf"),
};

export type FontWeight = 400 | 500 | 600 | 700 | 800;

/* @info - Satoshi has no 600 or 800, so they use the next weight up, as a browser does in the canvas. */
const names: Record<FontWeight, keyof typeof fontAssets> = {
	400: "Satoshi_Regular",
	500: "Satoshi_Medium",
	600: "Satoshi_Bold",
	700: "Satoshi_Bold",
	800: "Satoshi_Black",
};

/** Returns the Satoshi family for a weight, or undefined to use the system font when loading failed. */
export function fontFamily(
	weight: FontWeight,
	loaded: boolean,
): string | undefined {
	return loaded ? names[weight] : undefined;
}
