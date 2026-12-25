import { Stack } from "expo-router";
import { SessionProvider, useSession } from "../lib/session";

function Routes() {
	const { signedIn } = useSession();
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
	return (
		<SessionProvider>
			<Routes />
		</SessionProvider>
	);
}
