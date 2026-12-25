import { render } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { BackHandler } from "react-native";
import { ThemeProvider } from "../../theme";

export const renderThemed = (ui: ReactElement) =>
	render(<ThemeProvider fontsLoaded={false}>{ui}</ThemeProvider>);

/* @info - The test runtime has no hardware back button, so the handlers a screen registers are kept here and run by hand, the latest first. Call `restore` after each test. */
export function stubBackHandler() {
	let handlers: (() => boolean | null | undefined)[] = [];
	const spy = jest
		.spyOn(BackHandler, "addEventListener")
		.mockImplementation((_event, handler) => {
			handlers.push(handler as unknown as () => boolean | undefined);
			return {
				remove: () => {
					handlers = handlers.filter((h) => (h as unknown) !== handler);
				},
			};
		});
	return {
		/** True when a screen took the Back press. */
		press: () => {
			for (const h of [...handlers].reverse()) if (h()) return true;
			return false;
		},
		restore: () => spy.mockRestore(),
	};
}
