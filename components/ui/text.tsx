import { Text as RNText, type TextProps, type TextStyle } from "react-native";
import type { FontWeight } from "../../theme";
import { type Colors, useTheme } from "../../theme";

type Props = TextProps & {
	size?: 12 | 14 | 16 | 18 | 20 | 22 | 24 | 26 | 28 | 34;
	weight?: FontWeight;
	color?: keyof Colors;
	align?: TextStyle["textAlign"];
};

/* @info - All app text goes through here so it gets the theme colour and Geologica. Money and codes use tabular numbers so digits line up. */
export function Text({
	size = 16,
	weight = 400,
	color = "text",
	align,
	style,
	...rest
}: Props) {
	const theme = useTheme();
	return (
		<RNText
			{...rest}
			style={[
				{
					color: theme.colors[color],
					fontSize: size,
					lineHeight: Math.round(size * 1.4),
					fontFamily: theme.font(weight),
					fontWeight: theme.font(weight)
						? undefined
						: (String(weight) as TextStyle["fontWeight"]),
					textAlign: align,
					fontVariant: ["tabular-nums"],
				},
				style,
			]}
		/>
	);
}
