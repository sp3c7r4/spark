import * as SystemUI from "expo-system-ui";
import {
	createContext,
	type ReactNode,
	useContext,
	useEffect,
	useMemo,
} from "react";
import { Appearance, useColorScheme } from "react-native";
import { useSettings } from "../stores/settings";
import { type FontWeight, fontFamily } from "./fonts";
import { resolveScheme } from "./scheme";
import { colors, radius, space, type Theme } from "./tokens";

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({
	fontsLoaded,
	children,
}: {
	fontsLoaded: boolean;
	children: ReactNode;
}) {
	const mode = useSettings((s) => s.themeMode);
	const device = useColorScheme();

	/* @info - Telling the OS our choice keeps native pieces (keyboard, dialogs) in step and makes System follow the device live. */
	useEffect(() => {
		/* shortcut: the RN types omit null, but null is how the OS default is restored, drop the cast when the types allow it */
		Appearance.setColorScheme(mode === "system" ? (null as never) : mode);
	}, [mode]);

	const scheme = resolveScheme(mode, device);
	const theme = useMemo<Theme>(
		() => ({
			scheme,
			colors: colors[scheme],
			radius,
			space,
			font: (weight: FontWeight) => fontFamily(weight, fontsLoaded),
		}),
		[scheme, fontsLoaded],
	);

	useEffect(() => {
		SystemUI.setBackgroundColorAsync(theme.colors.background).catch(() => {});
	}, [theme.colors.background]);

	return (
		<ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>
	);
}

export function useTheme(): Theme {
	const theme = useContext(ThemeContext);
	if (!theme) throw new Error("useTheme must be used inside ThemeProvider");
	return theme;
}
