import { StatusBar } from "expo-status-bar";
import type { ReactNode } from "react";
import {
	KeyboardAvoidingView,
	Pressable,
	ScrollView,
	StyleSheet,
	View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTheme } from "../../theme";
import { Icon } from "./icon";
import { Text } from "./text";

type Props = {
	children: ReactNode;
	scroll?: boolean;
	/** Hides the scroll bar on a scrolling screen. */
	hideScrollbar?: boolean;
	footer?: ReactNode;
	/** Shows a round Back button. */
	onBack?: () => void;
	/** Small label on the right of the header, such as "2 of 5". */
	stepLabel?: string;
	/** `soft` is the off-white page used by the auth screens. */
	tone?: "default" | "soft";
	testID?: string;
};

/* @info - Base for every screen: theme background, safe areas, status bar that follows the theme, an optional header with a back button, content that stays clear of the keyboard, and an optional pinned footer for the main button. */
export function Screen({
	children,
	scroll = false,
	hideScrollbar = false,
	footer,
	onBack,
	stepLabel,
	tone = "default",
	testID,
}: Props) {
	const { colors, scheme } = useTheme();
	const background =
		tone === "soft" ? colors.backgroundSoft : colors.background;
	const header =
		onBack || stepLabel ? (
			<View style={styles.header}>
				{onBack ? (
					<Pressable
						accessibilityRole="button"
						accessibilityLabel="Back"
						onPress={onBack}
						style={[styles.back, { backgroundColor: colors.surface }]}
					>
						<Icon name="chevron-left-thin" size={22} />
					</Pressable>
				) : (
					<View />
				)}
				{stepLabel ? (
					<Text size={14} weight={500} color="textMuted">
						{stepLabel}
					</Text>
				) : null}
			</View>
		) : null;
	const content = (
		<>
			{header}
			{children}
		</>
	);
	const body = scroll ? (
		<ScrollView
			contentContainerStyle={styles.content}
			keyboardShouldPersistTaps="handled"
			showsVerticalScrollIndicator={!hideScrollbar}
		>
			{content}
		</ScrollView>
	) : (
		<View style={[styles.content, styles.fill]}>{content}</View>
	);
	return (
		<SafeAreaView
			testID={testID}
			style={[styles.fill, { backgroundColor: background }]}
		>
			<StatusBar style={scheme === "dark" ? "light" : "dark"} />
			<KeyboardAvoidingView behavior="padding" style={styles.fill}>
				{body}
				{footer ? <View style={styles.footer}>{footer}</View> : null}
			</KeyboardAvoidingView>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	fill: { flex: 1 },
	content: { padding: 20, gap: 16, flexGrow: 1 },
	header: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		minHeight: 44,
	},
	back: {
		width: 44,
		height: 44,
		borderRadius: 22,
		alignItems: "center",
		justifyContent: "center",
	},
	footer: { paddingHorizontal: 20, paddingBottom: 16, gap: 12 },
});
