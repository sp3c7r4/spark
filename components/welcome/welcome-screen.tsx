import { useFocusEffect, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSession } from "../../stores/session";
import { useSignup } from "../../stores/signup";
import { useTheme } from "../../theme";
import { SparkWordmark } from "../spark-wordmark";
import { Button } from "../ui/button";
import { Text } from "../ui/text";
import { WelcomeArt } from "./welcome-art";

export function WelcomeScreen() {
	const router = useRouter();
	const remembered = useSession((s) => s.status === "locked");
	const { colors, scheme } = useTheme();
	const insets = useSafeAreaInsets();
	/* @info - Focus, not mount: Phone is pushed on top, so Back reaches this same screen without remounting it. */
	useFocusEffect(
		useCallback(() => {
			useSignup.getState().reset();
		}, []),
	);
	return (
		<View
			testID="welcome-screen"
			style={[styles.root, { backgroundColor: colors.backgroundSoft }]}
		>
			<StatusBar style={scheme === "dark" ? "light" : "dark"} />
			<WelcomeArt />
			<View
				style={[
					styles.content,
					{
						paddingTop: insets.top + 34,
						paddingBottom: Math.max(36, insets.bottom + 16),
					},
				]}
			>
				<SparkWordmark
					width={107}
					animate={false}
					color={colors.text}
					boltColor={colors.accent}
				/>
				<View style={styles.copy}>
					<Text size={32} weight={500} align="center" style={styles.headline}>
						{"Say it. Check it.\nIt’s paid."}
					</Text>
					<Text color="textMuted" align="center" style={styles.promise}>
						Pay by chat, voice or photo. No money moves until you approve.
					</Text>
				</View>
				<View style={styles.buttons}>
					<Button
						label="Create account"
						variant="accent"
						onPress={() => router.push("/phone")}
					/>
					<Button
						label="Log in"
						variant="soft"
						onPress={() => router.push(remembered ? "/login" : "/phone")}
					/>
				</View>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	root: { flex: 1, overflow: "hidden" },
	content: { flex: 1, paddingHorizontal: 20 },
	copy: { marginTop: "auto", alignItems: "center" },
	headline: { lineHeight: 40, letterSpacing: -0.64 },
	promise: { marginTop: 10, marginBottom: 24, maxWidth: 300 },
	buttons: { gap: 8 },
});
