import type { ReactNode } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "../../theme";

/* @info - The bottom sheet from the Review and PIN boards: a dim backdrop, a grabber, rounded top. A tap on the dim area and the Android back key both call `onClose`. */
export function BillSheet({
	visible,
	label,
	onClose,
	children,
}: {
	visible: boolean;
	label: string;
	onClose: () => void;
	children: ReactNode;
}) {
	const { colors, scheme } = useTheme();
	return (
		<Modal
			visible={visible}
			transparent
			animationType="slide"
			onRequestClose={onClose}
			statusBarTranslucent
		>
			<View style={styles.root}>
				<Pressable
					accessibilityLabel="Close"
					accessibilityRole="button"
					style={styles.dim}
					onPress={onClose}
				/>
				<View
					accessibilityViewIsModal
					accessibilityLabel={label}
					style={[styles.sheet, { backgroundColor: colors.surface }]}
				>
					<View
						style={[
							styles.grabber,
							{
								backgroundColor:
									scheme === "dark" ? colors.hairline : colors.fillSoft,
							},
						]}
					/>
					{children}
				</View>
			</View>
		</Modal>
	);
}

const styles = StyleSheet.create({
	/* @info - The dim layer fills the whole screen and the sheet sits on top, so the corners of the rounded sheet show dimmed screen behind them, not the bare screen. */
	root: { flex: 1, justifyContent: "flex-end" },
	dim: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0,0,0,0.6)" },
	sheet: {
		borderTopLeftRadius: 36,
		borderTopRightRadius: 36,
		paddingHorizontal: 20,
		paddingTop: 12,
		paddingBottom: 32,
	},
	grabber: {
		alignSelf: "center",
		width: 36,
		height: 5,
		borderRadius: 3,
		marginBottom: 20,
	},
});
