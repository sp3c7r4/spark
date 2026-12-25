import { type ReactNode, useEffect, useMemo } from "react";
import { AppState, View } from "react-native";
import { createInactivityTimer, INACTIVITY_MS } from "../lib/inactivity";
import { useSession } from "../stores/session";

/* @info - Wraps the signed-in screens. Any touch restarts the idle period. The touch is only observed (the capture handler returns false), so no tap is swallowed. */
export function InactivityGuard({ children }: { children: ReactNode }) {
	const signOut = useSession((s) => s.signOut);
	const timer = useMemo(
		() =>
			createInactivityTimer(INACTIVITY_MS, () => void signOut("inactivity")),
		[signOut],
	);

	useEffect(() => {
		timer.touch();
		const sub = AppState.addEventListener("change", (state) => {
			if (state === "active") timer.checkNow();
		});
		return () => {
			sub.remove();
			timer.stop();
		};
	}, [timer]);

	return (
		<View
			style={{ flex: 1 }}
			onStartShouldSetResponderCapture={() => {
				timer.touch();
				return false;
			}}
		>
			{children}
		</View>
	);
}
