import type { ReactNode } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "../../theme";
import { Icon } from "./icon";
import { Text } from "./text";

type Props = {
	visible: boolean;
	title: string;
	onClose: () => void;
	children: ReactNode;
};

/* @info - Bottom sheet for approvals and pickers. The Android back button and a tap on the dim area both close it. */
export function Sheet({ visible, title, onClose, children }: Props) {
	const { colors, radius } = useTheme();
	return (
		<Modal
			visible={visible}
			transparent
			animationType="slide"
			onRequestClose={onClose}
			statusBarTranslucent
		>
			<Pressable
				accessibilityLabel="Dismiss"
				style={styles.dim}
				onPress={onClose}
			/>
			<View
				style={[
					styles.sheet,
					{
						backgroundColor: colors.surface,
						borderTopLeftRadius: radius.xl,
						borderTopRightRadius: radius.xl,
					},
				]}
			>
				<View style={styles.header}>
					<Text size={20} weight={700} style={styles.title}>
						{title}
					</Text>
					<Pressable
						accessibilityRole="button"
						accessibilityLabel="Close"
						onPress={onClose}
						hitSlop={12}
						style={styles.close}
					>
						<Icon name="x" size={20} />
					</Pressable>
				</View>
				{children}
			</View>
		</Modal>
	);
}

const styles = StyleSheet.create({
	dim: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)" },
	sheet: { padding: 20, paddingBottom: 32, gap: 16 },
	header: { flexDirection: "row", alignItems: "center" },
	title: { flex: 1 },
	close: {
		width: 44,
		height: 44,
		alignItems: "center",
		justifyContent: "center",
	},
});
