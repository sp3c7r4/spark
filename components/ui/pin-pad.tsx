import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "../../theme";
import { Icon } from "./icon";
import { Text } from "./text";

type Props = {
	length?: number;
	disabled?: boolean;
	/** Leave the dots to the screen, which draws them where its layout wants. */
	hideDots?: boolean;
	onChange: (value: string) => void;
	onComplete: (value: string) => void;
};

const KEYS = [
	"1",
	"2",
	"3",
	"4",
	"5",
	"6",
	"7",
	"8",
	"9",
	"",
	"0",
	"Delete",
] as const;

/* @info - The digits live only in this component's state and go to the parent through the callbacks. They are never logged, never rendered back as text, and the screen should drop them once used. */
export function PinPad({
	length = 4,
	disabled,
	hideDots,
	onChange,
	onComplete,
}: Props) {
	const { colors } = useTheme();
	const [value, setValue] = useState("");

	const update = (next: string) => {
		setValue(next);
		onChange(next);
		if (next.length === length) onComplete(next);
	};
	const press = (key: string) => {
		if (disabled) return;
		if (key === "Delete") return update(value.slice(0, -1));
		if (value.length < length) update(value + key);
	};

	return (
		<View>
			{hideDots ? null : (
				<View
					accessible
					accessibilityLabel={`${value.length} of ${length} digits entered`}
					style={styles.dots}
				>
					{Array.from({ length }, (_, i) => (
						<View
							// biome-ignore lint/suspicious/noArrayIndexKey: fixed-length list, never reordered
							key={i}
							style={[
								styles.dot,
								{
									borderColor: colors.text,
									backgroundColor:
										i < value.length ? colors.text : "transparent",
								},
							]}
						/>
					))}
				</View>
			)}
			<View style={styles.grid}>
				{KEYS.map((key) =>
					key === "" ? (
						<View key="blank" style={styles.key} />
					) : (
						<Pressable
							key={key}
							accessibilityRole="button"
							accessibilityLabel={key}
							disabled={disabled}
							onPress={() => press(key)}
							style={({ pressed }) => [
								styles.key,
								{
									backgroundColor: pressed
										? colors.surfaceSubtle
										: "transparent",
								},
							]}
						>
							{key === "Delete" ? (
								<Icon name="backspace" size={28} color="danger" />
							) : (
								<Text size={28} weight={500}>
									{key}
								</Text>
							)}
						</Pressable>
					),
				)}
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	dots: {
		flexDirection: "row",
		justifyContent: "center",
		gap: 20,
		marginBottom: 32,
	},
	dot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2 },
	grid: { flexDirection: "row", flexWrap: "wrap" },
	key: {
		width: "33.333%",
		height: 72,
		borderRadius: 32,
		alignItems: "center",
		justifyContent: "center",
	},
});
