import Svg, { Path } from "react-native-svg";
import { type Colors, useTheme } from "../../theme";
import { type IconName, type IconPath, icons } from "./icons";

type Props = {
	name: IconName;
	size?: number;
	color?: keyof Colors;
	/** An exact colour for decorative artwork. Wins over `color`. */
	tint?: string;
	/** Give a label only when the icon alone carries meaning. Otherwise it is hidden from screen readers. */
	label?: string;
	testID?: string;
};

export function Icon({
	name,
	size = 20,
	color = "text",
	tint: exact,
	label,
	testID,
}: Props) {
	const theme = useTheme();
	const tint = exact ?? theme.colors[color];
	const def = icons[name];
	return (
		<Svg
			width={size}
			height={size}
			viewBox={def.viewBox}
			testID={testID}
			aria-hidden={label ? undefined : true}
			accessibilityLabel={label}
			accessible={label ? true : undefined}
			accessibilityRole={label ? "image" : undefined}
		>
			{def.paths.map((raw) => {
				const p: IconPath = raw;
				return (
					<Path
						key={p.d}
						d={p.d}
						fill={p.fill === "none" || (p.stroke && !p.fill) ? "none" : tint}
						stroke={p.stroke ? tint : undefined}
						strokeWidth={p.strokeWidth}
						strokeLinecap={p.strokeLinecap}
						strokeLinejoin={p.strokeLinejoin}
						fillRule={p.fillRule}
						clipRule={p.clipRule}
						opacity={p.opacity}
					/>
				);
			})}
		</Svg>
	);
}
