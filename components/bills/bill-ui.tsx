import type { ReactNode } from "react";
import {
	Image,
	type ImageSourcePropType,
	Pressable,
	StyleSheet,
	TextInput,
	View,
} from "react-native";
import Svg, { Line } from "react-native-svg";
import { useTheme } from "../../theme";
import { Icon } from "../ui/icon";
import { Text } from "../ui/text";

/* @info - Pieces both bill screens use, cut to the Airtime, Data and Electricity boards. */

const LOGOS: Record<string, ImageSourcePropType> = {
	mtn: require("../../assets/images/bills/mtn.png"),
	airtel: require("../../assets/images/bills/airtel.png"),
	glo: require("../../assets/images/bills/glo.png"),
	t2: require("../../assets/images/bills/t2.png"),
	ikeja: require("../../assets/images/bills/ikeja.png"),
	eko: require("../../assets/images/bills/eko.png"),
	ibadan: require("../../assets/images/bills/ibadan.png"),
	portharcourt: require("../../assets/images/bills/portharcourt.png"),
	kaduna: require("../../assets/images/bills/kaduna.png"),
};

/** A round logo, or two letters when there is no logo for it. */
export function Logo({
	id,
	name,
	size,
}: {
	id: string;
	name: string;
	size: number;
}) {
	const { colors } = useTheme();
	const source = LOGOS[id];
	const round = { width: size, height: size, borderRadius: size / 2 };
	return source ? (
		<Image
			accessibilityElementsHidden
			importantForAccessibility="no"
			source={source}
			style={round}
		/>
	) : (
		<View
			style={[
				round,
				styles.initials,
				{ backgroundColor: colors.surfaceSubtle },
			]}
		>
			<Text size={size > 50 ? 16 : 14} weight={500}>
				{name.slice(0, 2).toUpperCase()}
			</Text>
		</View>
	);
}

/** A network or provider you can pick: logo, a ring and a check when chosen, and a name. */
export function Choice({
	id,
	name,
	selected,
	onPress,
	width,
}: {
	id: string;
	name: string;
	selected: boolean;
	onPress: () => void;
	width?: number;
}) {
	const { colors } = useTheme();
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={name}
			accessibilityState={{ selected }}
			onPress={onPress}
			style={[styles.choice, width ? { width } : styles.choiceFlex]}
		>
			<View style={styles.logoBox}>
				<Logo id={id} name={name} size={56} />
				{selected ? (
					<>
						<View style={[styles.ring, { borderColor: colors.accent }]} />
						<View style={[styles.check, { backgroundColor: colors.accent }]}>
							<Icon name="check" size={14} tint={colors.onAccent} />
						</View>
					</>
				) : null}
			</View>
			<Text size={12} weight={500} align="center">
				{name}
			</Text>
		</Pressable>
	);
}

/** Back button and a title, as on the other screens. */
export function BillHeader({
	title,
	onBack,
}: {
	title: string;
	onBack: () => void;
}) {
	const { colors } = useTheme();
	return (
		<View style={styles.header}>
			<Pressable
				accessibilityRole="button"
				accessibilityLabel="Back"
				onPress={onBack}
				style={[styles.round, { backgroundColor: colors.surface }]}
			>
				<Icon name="chevron-left-thin" size={22} />
			</Pressable>
			<Text size={20} weight={500} accessibilityRole="header">
				{title}
			</Text>
		</View>
	);
}

/** Pill buttons where one is chosen: Airtime or Data, Prepaid or Postpaid, Daily, Weekly, Monthly. */
export function Pills<T extends string>({
	items,
	value,
	onChange,
}: {
	items: { id: T; label: string }[];
	value: T;
	onChange: (id: T) => void;
}) {
	const { colors } = useTheme();
	return (
		<View style={styles.pills}>
			{items.map((item) => {
				const on = item.id === value;
				return (
					<Pressable
						key={item.id}
						accessibilityRole="button"
						accessibilityState={{ selected: on }}
						onPress={() => onChange(item.id)}
						style={[
							styles.pill,
							{ backgroundColor: on ? colors.text : colors.fillSoft },
						]}
					>
						<Text
							size={14}
							weight={500}
							style={{ color: on ? colors.background : colors.text }}
						>
							{item.label}
						</Text>
					</Pressable>
				);
			})}
		</View>
	);
}

/** A white number field with a label above it. */
export function Field({
	label,
	value,
	onChangeText,
	placeholder,
	big,
	numeric = true,
	maxLength,
}: {
	label: string;
	value: string;
	onChangeText: (text: string) => void;
	placeholder: string;
	big?: boolean;
	/** A number pad. Turn off for words, such as a description. */
	numeric?: boolean;
	maxLength?: number;
}) {
	const { colors, font } = useTheme();
	return (
		<View style={styles.field}>
			<Text size={14} weight={500}>
				{label}
			</Text>
			<TextInput
				accessibilityLabel={label}
				keyboardType={numeric ? "number-pad" : "default"}
				inputMode={numeric ? "numeric" : "text"}
				maxLength={maxLength}
				value={value}
				onChangeText={onChangeText}
				placeholder={placeholder}
				placeholderTextColor={colors.textMuted}
				style={[
					styles.input,
					{
						backgroundColor: colors.surface,
						color: colors.text,
						fontFamily: font(big ? 500 : 400),
						fontSize: big ? 20 : 16,
					},
				]}
			/>
		</View>
	);
}

/** A grid of amounts or plans where one is chosen. */
export function Grid({
	children,
	columns = 3,
}: {
	children: ReactNode;
	columns?: number;
}) {
	return (
		<View style={styles.grid} accessibilityRole="radiogroup">
			{Array.isArray(children)
				? children.map((c, i) => (
						<View
							// biome-ignore lint/suspicious/noArrayIndexKey: fixed grid cells, never reordered
							key={i}
							style={{ width: `${100 / columns}%`, padding: 4 }}
						>
							{c}
						</View>
					))
				: children}
		</View>
	);
}

export function Tile({
	selected,
	height,
	onPress,
	label,
	children,
}: {
	selected: boolean;
	height: number;
	onPress: () => void;
	label: string;
	children: ReactNode;
}) {
	const { colors } = useTheme();
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={label}
			accessibilityState={{ selected }}
			onPress={onPress}
			style={[
				styles.tile,
				{
					height,
					backgroundColor: selected ? colors.accent : colors.surface,
					borderRadius: height > 60 ? 22 : 18,
				},
			]}
		>
			{children}
		</Pressable>
	);
}

/** A dashed line with half circles cut out at both ends, like a ticket. */
export function Tear({
	color,
	notch,
	inset = 22,
}: {
	color: string;
	notch: string;
	inset?: number;
}) {
	return (
		<View aria-hidden style={styles.tearWrap}>
			<View style={{ paddingHorizontal: inset }}>
				<Svg width="100%" height={2}>
					<Line
						x1="0"
						y1="1"
						x2="100%"
						y2="1"
						stroke={color}
						strokeWidth={2}
						strokeDasharray="6 6"
					/>
				</Svg>
			</View>
			<View style={[styles.notch, { left: -12, backgroundColor: notch }]} />
			<View style={[styles.notch, { right: -12, backgroundColor: notch }]} />
		</View>
	);
}

/** Label on the left, value on the right. */
export function Line2({
	label,
	value,
	big,
	muted,
}: {
	label: string;
	value: string;
	big?: boolean;
	muted?: boolean;
}) {
	return (
		<View style={styles.line}>
			<Text size={big ? 16 : 14} color={muted ? "textMuted" : "text"}>
				{label}
			</Text>
			<Text size={big ? 16 : 14} weight={big ? 500 : 400} align="right">
				{value}
			</Text>
		</View>
	);
}

const styles = StyleSheet.create({
	initials: { alignItems: "center", justifyContent: "center" },
	choice: { alignItems: "center", gap: 10 },
	choiceFlex: { flex: 1 },
	logoBox: { width: 56, height: 56 },
	ring: {
		position: "absolute",
		top: -5,
		left: -5,
		right: -5,
		bottom: -5,
		borderRadius: 33,
		borderWidth: 3,
	},
	check: {
		position: "absolute",
		right: -6,
		bottom: -5,
		width: 22,
		height: 22,
		borderRadius: 11,
		alignItems: "center",
		justifyContent: "center",
	},
	header: {
		flexDirection: "row",
		alignItems: "center",
		gap: 14,
		minHeight: 44,
	},
	round: {
		width: 44,
		height: 44,
		borderRadius: 22,
		alignItems: "center",
		justifyContent: "center",
	},
	pills: { flexDirection: "row", gap: 8 },
	pill: {
		height: 44,
		paddingHorizontal: 18,
		borderRadius: 22,
		alignItems: "center",
		justifyContent: "center",
	},
	field: { gap: 6 },
	input: { height: 56, borderRadius: 18, paddingHorizontal: 16 },
	grid: { flexDirection: "row", flexWrap: "wrap", margin: -4 },
	tile: { alignItems: "center", justifyContent: "center", overflow: "hidden" },
	tearWrap: { height: 2 },
	notch: {
		position: "absolute",
		top: -11,
		width: 24,
		height: 24,
		borderRadius: 12,
	},
	line: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
});
