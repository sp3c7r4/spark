import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { useTheme } from "../../theme";
import { BOLT_PATH } from "../spark-wordmark-paths";
import { Icon } from "./icon";

/* @info - Just the parts of the navigator's tab bar props that are used here, so this file does not depend on a deep import. */
type Props = {
	state: { index: number; routes: { key: string; name: string }[] };
	emitter: {
		emit: (event: {
			type: "tabPress";
			target: string;
			canPreventDefault: true;
		}) => { defaultPrevented: boolean };
	};
	navigateToTab: (routeKey: string) => void;
};

const TABS: Record<
	string,
	{ label: string; glyph: "home" | "spark" | "gear" }
> = {
	index: { label: "Home", glyph: "home" },
	spark: { label: "Spark", glyph: "spark" },
	settings: { label: "Settings", glyph: "gear" },
};

/* @info - The floating pill from the Tab bar states board. Only the three known tabs are drawn. The fade behind it keeps rows readable as they scroll under it. */
export function TabBar({ state, emitter, navigateToTab }: Props) {
	const { colors, scheme } = useTheme();
	const insets = useSafeAreaInsets();
	const page = scheme === "dark" ? colors.background : colors.backgroundSoft;
	return (
		<View pointerEvents="box-none" style={styles.wrap}>
			<Svg
				pointerEvents="none"
				width="100%"
				height={120 + insets.bottom}
				style={styles.fade}
			>
				<Defs>
					<LinearGradient id="fade" x1="0" y1="1" x2="0" y2="0">
						<Stop offset="0.3" stopColor={page} stopOpacity="1" />
						<Stop offset="1" stopColor={page} stopOpacity="0" />
					</LinearGradient>
				</Defs>
				<Rect width="100%" height="100%" fill="url(#fade)" />
			</Svg>
			<View
				accessibilityRole="tablist"
				style={[
					styles.bar,
					{ backgroundColor: colors.bar, marginBottom: 24 + insets.bottom },
				]}
			>
				{state.routes
					.filter((route) => TABS[route.name])
					.map((route) => {
						const tab = TABS[route.name];
						if (!tab) return null;
						const focused = state.routes[state.index]?.key === route.key;
						const tint = focused ? colors.onAccent : colors.barIcon;
						const press = () => {
							const event = emitter.emit({
								type: "tabPress",
								target: route.key,
								canPreventDefault: true,
							});
							if (!focused && !event.defaultPrevented) {
								navigateToTab(route.key);
							}
						};
						return (
							<Pressable
								key={route.key}
								accessibilityRole="tab"
								accessibilityLabel={tab.label}
								accessibilityState={{ selected: focused }}
								onPress={press}
								style={[
									styles.button,
									focused && { backgroundColor: colors.accent },
								]}
							>
								{tab.glyph === "spark" ? (
									<Svg
										width={16}
										height={28}
										viewBox="621 0 140.4 245.4"
										aria-hidden
									>
										<Path d={BOLT_PATH} fill={tint} />
									</Svg>
								) : (
									<Icon name={tab.glyph} size={26} tint={tint} />
								)}
							</Pressable>
						);
					})}
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	wrap: {
		position: "absolute",
		left: 0,
		right: 0,
		bottom: 0,
		alignItems: "center",
		justifyContent: "flex-end",
	},
	fade: { position: "absolute", left: 0, right: 0, bottom: 0 },
	bar: {
		flexDirection: "row",
		gap: 8,
		padding: 8,
		borderRadius: 36,
	},
	button: {
		width: 56,
		height: 56,
		borderRadius: 28,
		alignItems: "center",
		justifyContent: "center",
	},
});
