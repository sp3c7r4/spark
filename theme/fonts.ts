import {
	Geologica_400Regular,
	Geologica_500Medium,
	Geologica_600SemiBold,
	Geologica_700Bold,
	Geologica_800ExtraBold,
} from "@expo-google-fonts/geologica";

/* @info - Passed to useFonts. If loading fails the app keeps the system sans-serif, see FontFamily fallback. */
export const fontAssets = {
	Geologica_400Regular,
	Geologica_500Medium,
	Geologica_600SemiBold,
	Geologica_700Bold,
	Geologica_800ExtraBold,
};

export type FontWeight = 400 | 500 | 600 | 700 | 800;

const names: Record<FontWeight, keyof typeof fontAssets> = {
	400: "Geologica_400Regular",
	500: "Geologica_500Medium",
	600: "Geologica_600SemiBold",
	700: "Geologica_700Bold",
	800: "Geologica_800ExtraBold",
};

/** Returns the Geologica family for a weight, or undefined to use the system font when loading failed. */
export function fontFamily(
	weight: FontWeight,
	loaded: boolean,
): string | undefined {
	return loaded ? names[weight] : undefined;
}
