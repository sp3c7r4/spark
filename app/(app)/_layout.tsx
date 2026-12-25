import { Stack } from "expo-router";
import { InactivityGuard } from "../../components/inactivity-guard";

export default function AppLayout() {
	return (
		<InactivityGuard>
			<Stack>
				<Stack.Screen name="(tabs)" options={{ headerShown: false }} />
			</Stack>
		</InactivityGuard>
	);
}
