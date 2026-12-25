import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { ThemeMode } from "../theme/scheme";

type SettingsState = {
	themeMode: ThemeMode;
	balanceHidden: boolean;
	biometricsEnabled: boolean;
	setThemeMode: (mode: ThemeMode) => void;
	setBalanceHidden: (hidden: boolean) => void;
	setBiometricsEnabled: (enabled: boolean) => void;
};

/* @info - Device preferences only, kept in plain storage. Tokens, PINs, OTPs and BVNs never go here. */
export const useSettings = create<SettingsState>()(
	persist(
		(set) => ({
			themeMode: "system",
			balanceHidden: false,
			biometricsEnabled: false,
			setThemeMode: (themeMode) => set({ themeMode }),
			setBalanceHidden: (balanceHidden) => set({ balanceHidden }),
			setBiometricsEnabled: (biometricsEnabled) => set({ biometricsEnabled }),
		}),
		{
			name: "spark-settings",
			storage: createJSONStorage(() => AsyncStorage),
			partialize: ({ themeMode, balanceHidden, biometricsEnabled }) => ({
				themeMode,
				balanceHidden,
				biometricsEnabled,
			}),
		},
	),
);

/** True once saved settings have been read, so the first screen already has the right theme. */
export function useSettingsHydrated(): boolean {
	const [hydrated, setHydrated] = useState(useSettings.persist.hasHydrated());
	useEffect(() => {
		const unsubscribe = useSettings.persist.onFinishHydration(() =>
			setHydrated(true),
		);
		setHydrated(useSettings.persist.hasHydrated());
		return unsubscribe;
	}, []);
	return hydrated;
}
