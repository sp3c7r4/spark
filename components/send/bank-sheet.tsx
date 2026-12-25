import { useState } from "react";
import {
	Pressable,
	ScrollView,
	StyleSheet,
	TextInput,
	View,
} from "react-native";
import { useTheme } from "../../theme";
import { BillSheet } from "../bills/bill-sheet";
import { Text } from "../ui/text";

/* @info - "Choose a bank" with a search box. Matching ignores case and stays on this phone. */
export function BankSheet({
	visible,
	banks,
	onPick,
	onClose,
}: {
	visible: boolean;
	banks: string[];
	onPick: (bank: string) => void;
	onClose: () => void;
}) {
	const { colors, font } = useTheme();
	const [find, setFind] = useState("");
	const shown = banks.filter((b) =>
		b.toLowerCase().includes(find.trim().toLowerCase()),
	);
	return (
		<BillSheet visible={visible} label="Choose a bank" onClose={onClose}>
			<View style={styles.body}>
				<Text size={20} weight={500} accessibilityRole="header">
					Choose a bank
				</Text>
				<TextInput
					accessibilityLabel="Search banks"
					placeholder="Search banks"
					placeholderTextColor={colors.textMuted}
					autoCorrect={false}
					autoCapitalize="none"
					value={find}
					onChangeText={setFind}
					style={[
						styles.search,
						{
							backgroundColor: colors.surfaceSubtle,
							color: colors.text,
							fontFamily: font(400),
						},
					]}
				/>
				<ScrollView keyboardShouldPersistTaps="handled" style={styles.list}>
					{shown.map((bank) => (
						<Pressable
							key={bank}
							accessibilityRole="button"
							accessibilityLabel={bank}
							onPress={() => {
								setFind("");
								onPick(bank);
							}}
							style={styles.row}
						>
							<Text>{bank}</Text>
						</Pressable>
					))}
					{shown.length === 0 ? (
						<Text color="textMuted" style={styles.none}>
							No bank matches that. Check the spelling.
						</Text>
					) : null}
				</ScrollView>
			</View>
		</BillSheet>
	);
}

const styles = StyleSheet.create({
	body: { height: 480, gap: 14 },
	search: { height: 56, borderRadius: 18, paddingHorizontal: 16, fontSize: 16 },
	list: { flex: 1 },
	row: { height: 52, justifyContent: "center" },
	none: { marginVertical: 16 },
});
