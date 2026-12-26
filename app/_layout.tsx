import { Asset } from "expo-asset";
import { useFonts } from "expo-font";
import { Stack, useRouter } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useRef, useState } from "react";
import { BALANCE_ART } from "../components/home/balance-card";
import { useSession } from "../stores/session";
import { useSettingsHydrated } from "../stores/settings";
import { fontAssets, ThemeProvider } from "../theme";

/* @info - Keep the native splash up until fonts, saved settings and the stored session are ready, so there is no flash of the wrong theme. */
SplashScreen.preventAutoHideAsync();

function Routes() {
	const status = useSession((s) => s.status);
	const signedIn = status === "signed-in";
	const router = useRouter();
	const wasSignedIn = useRef(false);

	/* @info - When a session ends, go there on purpose: Log in if the device still remembers the user (locked), Welcome if not. The router's own fallback after a guard flips is not predictable. */
	useEffect(() => {
		if (wasSignedIn.current && !signedIn) {
			router.replace(status === "locked" ? "/login" : "/welcome");
		}
		wasSignedIn.current = signedIn;
	}, [signedIn, status, router]);

	return (
		<Stack screenOptions={{ headerShown: false }}>
			<Stack.Protected guard={!signedIn}>
				<Stack.Screen name="(auth)" />
			</Stack.Protected>
			<Stack.Protected guard={signedIn}>
				<Stack.Screen name="(app)" />
			</Stack.Protected>
		</Stack>
	);
}

export default function RootLayout() {
	const [fontsLoaded, fontError] = useFonts(fontAssets);
	const settingsReady = useSettingsHydrated();
	const [sessionReady, setSessionReady] = useState(false);
	const [artReady, setArtReady] = useState(false);

	useEffect(() => {
		const session = useSession.getState();
		session.listenForUnauthorized();
		session.restore().finally(() => setSessionReady(true));
	}, []);

	useEffect(() => {
		// A failed preload only means the card loads its image the slow way.
		Asset.loadAsync(BALANCE_ART)
			.catch(() => undefined)
			.finally(() => setArtReady(true));
	}, []);

	const ready =
		(fontsLoaded || fontError !== null) &&
		settingsReady &&
		sessionReady &&
		artReady;
	useEffect(() => {
		if (ready) SplashScreen.hideAsync();
	}, [ready]);

	if (!ready) return null;
	return (
		<ThemeProvider fontsLoaded={fontsLoaded}>
			<Routes />
		</ThemeProvider>
	);
}
