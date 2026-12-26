import { StyleSheet, View } from "react-native";
import { Button } from "../ui/button";
import { Sheet } from "../ui/sheet";
import { Text } from "../ui/text";

/* @info - Where a bill photo comes from. The line about cards is there because the photo goes to the AI reader. */
export function PhotoSheet({
	visible,
	onClose,
	onPick,
}: {
	visible: boolean;
	onClose: () => void;
	onPick: (from: "camera" | "library") => void;
}) {
	return (
		<Sheet visible={visible} title="Add a photo of a bill" onClose={onClose}>
			<View style={styles.body}>
				<Text color="textMuted">
					Don’t photograph cards, your PIN or other banking details.
				</Text>
				<Button label="Take photo" onPress={() => onPick("camera")} />
				<Button
					label="Choose from library"
					variant="soft"
					onPress={() => onPick("library")}
				/>
				<Button label="Cancel" variant="ghost" onPress={onClose} />
			</View>
		</Sheet>
	);
}

const styles = StyleSheet.create({ body: { gap: 10 } });
