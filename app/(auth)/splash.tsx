import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { AccessibilityInfo, StyleSheet, View } from "react-native";
import { SparkWordmark } from "../../components/spark-wordmark";
import { useSession } from "../../stores/session";

const BRAND_YELLOW = "#FDCB05";
const HOLD_MS = 900; // pause on the finished logo before moving on

export default function Splash() {
	const router = useRouter();
	const [reduceMotion, setReduceMotion] = useState<boolean | null>(null);
	const [done, setDone] = useState(false);

	useEffect(() => {
		AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
	}, []);

	useEffect(() => {
		if (!done) return;
		const t = setTimeout(
			() =>
				router.replace(
					useSession.getState().status === "locked" ? "/login" : "/welcome",
				),
			HOLD_MS,
		);
		return () => clearTimeout(t);
	}, [done, router]);

	return (
		<View style={styles.screen}>
			<StatusBar style="dark" />
			{reduceMotion === null ? null : (
				<SparkWordmark
					color="#000000"
					animate={!reduceMotion}
					onDone={() => setDone(true)}
				/>
			)}
		</View>
	);
}

const styles = StyleSheet.create({
	screen: {
		flex: 1,
		alignItems: "center",
		justifyContent: "center",
		backgroundColor: BRAND_YELLOW,
	},
});
