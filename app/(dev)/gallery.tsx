import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Banner } from "../../components/ui/banner";
import { Button } from "../../components/ui/button";
import { Icon } from "../../components/ui/icon";
import { type IconName, icons } from "../../components/ui/icons";
import { PinPad } from "../../components/ui/pin-pad";
import { Row } from "../../components/ui/row";
import { Sheet } from "../../components/ui/sheet";
import { Skeleton } from "../../components/ui/skeleton";
import { EmptyView, ErrorView } from "../../components/ui/state-views";
import { StatusChip } from "../../components/ui/status-chip";
import { Text } from "../../components/ui/text";
import { TextField } from "../../components/ui/text-field";
import { formatKobo } from "../../lib/money";
import { useSettings } from "../../stores/settings";
import { useTheme } from "../../theme";

/* @info - Development-only page that shows every shared piece, for checking light and dark on the emulator. Opened at /gallery. */
export default function Gallery() {
	const { colors, space } = useTheme();
	const mode = useSettings((s) => s.themeMode);
	const setMode = useSettings((s) => s.setThemeMode);
	const [text, setText] = useState("");
	const [sheet, setSheet] = useState(false);
	const next =
		mode === "system" ? "light" : mode === "light" ? "dark" : "system";
	return (
		<ScrollView
			style={{ backgroundColor: colors.background }}
			contentContainerStyle={[styles.content, { gap: space[6] }]}
		>
			<Text size={26} weight={700}>
				Gallery
			</Text>
			<Button
				label={`Theme: ${mode} (tap for ${next})`}
				variant="secondary"
				onPress={() => setMode(next)}
			/>
			<Text size={34} weight={700}>
				{formatKobo(24835075)}
			</Text>
			<View style={styles.buttons}>
				<Button label="Primary" onPress={() => {}} />
				<Button label="Accent" variant="accent" onPress={() => {}} />
				<Button label="Danger" variant="danger" onPress={() => {}} />
				<Button label="Loading" loading onPress={() => {}} />
				<Button label="Disabled" disabled onPress={() => {}} />
			</View>
			<TextField
				label="Account number"
				value={text}
				onChangeText={setText}
				placeholder="10 digits"
				keyboardType="number-pad"
			/>
			<TextField
				label="With error"
				value=""
				onChangeText={() => {}}
				error="Account number must be 10 digits"
			/>
			<View style={styles.buttons}>
				<StatusChip status="successful" />
				<StatusChip status="pending" />
				<StatusChip status="failed" />
			</View>
			<Banner
				tone="danger"
				message="No connection. Check your internet and try again."
			/>
			<Banner message="Your payment is pending. Do not send it again." />
			<View>
				<Row
					title="Transfer limit"
					subtitle="₦500,000.00 per day"
					icon="gauge"
					onPress={() => {}}
				/>
				<Row title="Version" trailing="1.0.0" icon="help-circle" />
			</View>
			<View style={styles.buttons}>
				<Skeleton height={20} width="60%" />
				<Skeleton height={56} />
			</View>
			<EmptyView
				title="No transactions yet"
				note="Money you send or receive shows up here."
			/>
			<ErrorView
				message="No connection. Check your internet and try again."
				onRetry={() => {}}
			/>
			<Button
				label="Open sheet"
				variant="secondary"
				onPress={() => setSheet(true)}
			/>
			<Sheet
				visible={sheet}
				title="Approve payment"
				onClose={() => setSheet(false)}
			>
				<Text>Send {formatKobo(500000)} to Ada Obi?</Text>
				<Button label="Approve" onPress={() => setSheet(false)} />
			</Sheet>
			<PinPad onChange={() => {}} onComplete={() => {}} />
			<View style={styles.icons}>
				{(Object.keys(icons) as IconName[]).map((name) => (
					<View key={name} style={styles.icon}>
						<Icon name={name} size={26} />
						<Text size={12} color="textMuted">
							{name}
						</Text>
					</View>
				))}
			</View>
		</ScrollView>
	);
}

const styles = StyleSheet.create({
	content: { padding: 24, paddingTop: 56 },
	buttons: { gap: 12 },
	icons: { flexDirection: "row", flexWrap: "wrap", gap: 16 },
	icon: { width: 88, alignItems: "center", gap: 4 },
});
