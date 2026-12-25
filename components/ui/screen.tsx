import { StatusBar } from "expo-status-bar";
import type { ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "../../theme";

type Props = { children: ReactNode; scroll?: boolean; footer?: ReactNode };

/* @info - Base for every screen: theme background, safe areas, status bar that follows the theme, and an optional pinned footer for the main button. */
export function Screen({ children, scroll = false, footer }: Props) {
	const { colors, scheme } = useTheme();
	const body = scroll ? (
		<ScrollView
			contentContainerStyle={styles.content}
			keyboardShouldPersistTaps="handled"
		>
			{children}
		</ScrollView>
	) : (
		<View style={[styles.content, styles.fill]}>{children}</View>
	);
	return (
		<SafeAreaView style={[styles.fill, { backgroundColor: colors.background }]}>
			<StatusBar style={scheme === "dark" ? "light" : "dark"} />
			{body}
			{footer ? <View style={styles.footer}>{footer}</View> : null}
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	fill: { flex: 1 },
	content: { padding: 20, gap: 16, flexGrow: 1 },
	footer: { paddingHorizontal: 20, paddingBottom: 16, gap: 12 },
});
