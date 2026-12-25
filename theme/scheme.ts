import type { Scheme } from "./tokens";

export type ThemeMode = "system" | "light" | "dark";

export function resolveScheme(
	mode: ThemeMode,
	device: Scheme | null | undefined,
): Scheme {
	if (mode === "system") return device ?? "light";
	return mode;
}
