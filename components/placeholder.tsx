import { type Href, useRouter } from "expo-router";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

type Action = { label: string; to?: Href; onPress?: () => void };

export function Placeholder({
	title,
	note,
	actions = [],
}: {
	title: string;
	note?: string;
	actions?: Action[];
}) {
	const router = useRouter();
	return (
		<ScrollView contentContainerStyle={styles.container}>
			<View style={styles.header}>
				<Text style={styles.title}>{title}</Text>
				{note ? <Text style={styles.note}>{note}</Text> : null}
			</View>
			{actions.map((a) => (
				<Pressable
					key={a.label}
					style={({ pressed }) => [styles.button, pressed && styles.pressed]}
					onPress={() => (a.onPress ? a.onPress() : a.to && router.push(a.to))}
				>
					<Text style={styles.buttonText}>{a.label}</Text>
				</Pressable>
			))}
		</ScrollView>
	);
}

const styles = StyleSheet.create({
	container: {
		flexGrow: 1,
		justifyContent: "center",
		gap: 16,
		padding: 24,
		backgroundColor: "#fff",
	},
	header: { gap: 4 },
	title: { fontSize: 24, fontWeight: "700", color: "#171717" },
	note: { color: "#737373" },
	button: {
		alignItems: "center",
		padding: 16,
		borderRadius: 12,
		backgroundColor: "#171717",
	},
	pressed: { opacity: 0.8 },
	buttonText: { color: "#fff", fontWeight: "600" },
});
