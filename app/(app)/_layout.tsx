import { Stack } from "expo-router";
import { InactivityGuard } from "../../components/inactivity-guard";
import { OfflineBanner } from "../../components/ui/offline-banner";

export default function AppLayout() {
	return (
		<InactivityGuard>
			<OfflineBanner />
			<Stack>
				<Stack.Screen name="(tabs)" options={{ headerShown: false }} />
				<Stack.Screen name="notifications" options={{ headerShown: false }} />
				<Stack.Screen name="activity" options={{ headerShown: false }} />
				<Stack.Screen name="profile" options={{ headerShown: false }} />
				<Stack.Screen name="limit" options={{ headerShown: false }} />
				<Stack.Screen name="freeze" options={{ headerShown: false }} />
				<Stack.Screen name="send" options={{ headerShown: false }} />
				<Stack.Screen name="receive" options={{ headerShown: false }} />
				<Stack.Screen name="airtime" options={{ headerShown: false }} />
				<Stack.Screen name="electricity" options={{ headerShown: false }} />
				<Stack.Screen
					name="chat-history/index"
					options={{ headerShown: false }}
				/>
				<Stack.Screen
					name="chat-history/[id]"
					options={{ headerShown: false }}
				/>
				<Stack.Screen
					name="transaction/[id]"
					options={{ headerShown: false }}
				/>
				<Stack.Screen
					name="ready"
					options={{ headerShown: false, gestureEnabled: false }}
				/>
			</Stack>
		</InactivityGuard>
	);
}
