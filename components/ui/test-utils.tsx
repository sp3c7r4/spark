import { render } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { ThemeProvider } from "../../theme";

export const renderThemed = (ui: ReactElement) =>
	render(<ThemeProvider fontsLoaded={false}>{ui}</ThemeProvider>);
