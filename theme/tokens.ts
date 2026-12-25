/* @info - Values measured from the design canvas boards (HomeLight, HomeDark, Pin, TabBar). Screens use these tokens, never literal colours. */

export type Scheme = "light" | "dark";

export type Colors = {
	background: string;
	/** Page background used by marketing style screens such as Welcome. */
	backgroundSoft: string;
	/** Fill of the soft button. */
	fillSoft: string;
	surface: string;
	surfaceSubtle: string;
	text: string;
	textMuted: string;
	hairline: string;
	accent: string;
	onAccent: string;
	danger: string;
	success: string;
	info: string;
	/** Fill of the floating tab bar. */
	bar: string;
	/** Icons on the tab bar that are not selected. */
	barIcon: string;
};

const shared = {
	accent: "#FDCB05",
	onAccent: "#0B0B0C",
	danger: "#D92D3A",
	success: "#118A4E",
	info: "#3B82F6",
	barIcon: "#B9B9B6",
};

export const colors: Record<Scheme, Colors> = {
	light: {
		background: "#FFFFFF",
		backgroundSoft: "#F4F4F1",
		fillSoft: "#E2E2DD",
		surface: "#FFFFFF",
		surfaceSubtle: "#F1F1ED",
		text: "#0B0B0C",
		textMuted: "#63635F",
		hairline: "#B9B9B6",
		bar: "#0B0B0C",
		...shared,
	},
	dark: {
		background: "#0B0B0C",
		backgroundSoft: "#0B0B0C",
		fillSoft: "#2B2B2E",
		surface: "#171719",
		surfaceSubtle: "#242427",
		text: "#F6F6F3",
		textMuted: "#A3A3A0",
		hairline: "#252528",
		bar: "#242427",
		...shared,
	},
};

export const radius = {
	xs: 6,
	sm: 12,
	md: 22,
	lg: 28,
	xl: 32,
	xxl: 36,
} as const;

/* @info - Spacing steps are multiples of 4: space[1] is 4, space[4] is 16. */
export const space = [0, 4, 8, 12, 16, 20, 24, 32, 40, 48] as const;

export const textSizes = [12, 14, 16, 18, 20, 22, 24, 26, 28, 32, 34] as const;

export type Theme = {
	scheme: Scheme;
	colors: Colors;
	radius: typeof radius;
	space: typeof space;
	/** Satoshi family for a weight, or undefined (system font) if it failed to load. */
	font: (weight: 400 | 500 | 600 | 700 | 800) => string | undefined;
};
