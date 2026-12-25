import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSettings } from "./settings";

beforeEach(async () => {
	await AsyncStorage.clear();
	useSettings.setState(useSettings.getInitialState());
});

describe("settings store", () => {
	it("defaults to system theme, balance visible, biometrics off", () => {
		expect(useSettings.getState()).toMatchObject({
			themeMode: "system",
			balanceHidden: false,
			biometricsEnabled: false,
		});
	});
	it("saves a theme choice to storage", async () => {
		useSettings.getState().setThemeMode("dark");
		await new Promise((r) => setTimeout(r, 0));
		const saved = JSON.parse(
			(await AsyncStorage.getItem("spark-settings")) ?? "{}",
		);
		expect(saved.state.themeMode).toBe("dark");
	});
	it("restores saved settings after a restart", async () => {
		await AsyncStorage.setItem(
			"spark-settings",
			JSON.stringify({
				state: {
					themeMode: "dark",
					balanceHidden: true,
					biometricsEnabled: true,
				},
				version: 0,
			}),
		);
		await useSettings.persist.rehydrate();
		expect(useSettings.getState()).toMatchObject({
			themeMode: "dark",
			balanceHidden: true,
			biometricsEnabled: true,
		});
	});
	it("never stores secrets: only the three settings are saved", async () => {
		useSettings.getState().setThemeMode("light");
		await new Promise((r) => setTimeout(r, 0));
		const saved = JSON.parse(
			(await AsyncStorage.getItem("spark-settings")) ?? "{}",
		);
		expect(Object.keys(saved.state).sort()).toEqual([
			"balanceHidden",
			"biometricsEnabled",
			"themeMode",
		]);
	});
});
