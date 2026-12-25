import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import {
	digitsOnly,
	koboToNairaDigits,
	nairaDigitsToKobo,
} from "../../lib/bills";
import { formatKobo } from "../../lib/money";
import { ApiError, getApi } from "../../services/api";
import type { LimitInfo } from "../../services/api/types";
import { useTheme } from "../../theme";
import { BillHeader } from "../bills/bill-ui";
import { PinSheet } from "../bills/pin-sheet";
import { Button } from "../ui/button";
import { Screen } from "../ui/screen";
import { Skeleton } from "../ui/skeleton";
import { ErrorView } from "../ui/state-views";
import { Text } from "../ui/text";
import { usePinAction } from "./use-pin-action";

type Load =
	| { status: "loading" }
	| { status: "error"; error: ApiError }
	| { status: "ready"; limit: LimitInfo };

export function LimitScreen() {
	const router = useRouter();
	const { colors, font } = useTheme();
	const [load, setLoad] = useState<Load>({ status: "loading" });
	const [digits, setDigits] = useState("");
	const [message, setMessage] = useState<string | null>(null);
	const loadId = useRef(0);
	useEffect(
		() => () => {
			loadId.current += 1;
		},
		[],
	);
	const fetchLimit = useCallback(async () => {
		const mine = ++loadId.current;
		setLoad({ status: "loading" });
		try {
			const limit = await getApi().limits.get();
			if (mine === loadId.current) {
				setLoad({ status: "ready", limit });
				setDigits(koboToNairaDigits(limit.dailyKobo));
			}
		} catch (e) {
			if (mine === loadId.current) {
				setLoad({
					status: "error",
					error: e instanceof ApiError ? e : new ApiError("unknown"),
				});
			}
		}
	}, []);
	useEffect(() => {
		void fetchLimit();
	}, [fetchLimit]);

	const valueKobo = nairaDigitsToKobo(digits);
	const saved = load.status === "ready" ? load.limit : null;
	const pin = usePinAction(
		useCallback(
			(p: string) => getApi().limits.set({ dailyKobo: valueKobo, pin: p }),
			[valueKobo],
		),
		useCallback((limit: LimitInfo) => {
			setLoad({ status: "ready", limit });
			setDigits(koboToNairaDigits(limit.dailyKobo));
			setMessage("Your new limit is saved.");
		}, []),
	);

	const back = () => (router.canGoBack() ? router.back() : router.replace("/"));
	const dirty = !!saved && valueKobo > 0 && valueKobo !== saved.dailyKobo;
	const usedKobo = saved?.usedTodayKobo ?? 0;
	const leftKobo = saved?.remainingTodayKobo ?? 0;
	const savedKobo = saved?.dailyKobo ?? 0;
	const share =
		savedKobo > 0 ? Math.min(100, (usedKobo / savedKobo) * 100) : 100;
	const note =
		pin.failure ??
		message ??
		(!dirty
			? "You can change this any time."
			: valueKobo > (saved?.dailyKobo ?? 0)
				? "To raise your limit, we’ll ask for your PIN."
				: "A lower limit starts right away. We’ll ask for your PIN.");

	return (
		<Screen
			scroll
			tone="soft"
			testID="limit"
			footer={
				saved ? (
					<Button
						label="Save limit"
						variant="accent"
						disabled={!dirty}
						onPress={pin.start}
					/>
				) : undefined
			}
		>
			<BillHeader title="Transfer limit" onBack={back} />
			{load.status === "loading" ? (
				<View testID="limit-loading" style={styles.gap}>
					<Skeleton height={170} />
					<Skeleton height={60} />
				</View>
			) : load.status === "error" ? (
				<ErrorView message={load.error.userMessage} onRetry={fetchLimit} />
			) : (
				<>
					<View style={[styles.card, { backgroundColor: colors.surface }]}>
						<Text size={14} weight={500} color="textMuted">
							Most you can send in a day
						</Text>
						<TextInput
							accessibilityLabel="Most you can send in a day"
							keyboardType="number-pad"
							inputMode="numeric"
							value={digits ? formatKobo(valueKobo, true) : ""}
							onChangeText={(t) => {
								setDigits(digitsOnly(t, 9).replace(/^0+/, ""));
								setMessage(null);
							}}
							placeholder="₦0"
							placeholderTextColor={colors.textMuted}
							style={[
								styles.input,
								{ color: colors.text, fontFamily: font(500) },
							]}
						/>
						<View
							accessible
							accessibilityRole="image"
							accessibilityLabel={`${formatKobo(usedKobo, true)} of ${formatKobo(savedKobo, true)} used today`}
							style={[styles.track, { backgroundColor: colors.fillSoft }]}
						>
							<View
								style={[
									styles.fill,
									{ width: `${share}%`, backgroundColor: colors.accent },
								]}
							/>
						</View>
						<View style={styles.between}>
							<Text size={14} color="textMuted">
								{`Used today ${formatKobo(usedKobo, true)}`}
							</Text>
							<Text size={14}>{`${formatKobo(leftKobo, true)} left`}</Text>
						</View>
					</View>
					<Text size={16} weight={500} style={styles.choose}>
						Choose a limit
					</Text>
					<View style={styles.grid}>
						{load.limit.optionsKobo.map((o) => {
							const on = o === valueKobo;
							return (
								<Pressable
									key={o}
									accessibilityRole="button"
									accessibilityLabel={formatKobo(o, true)}
									accessibilityState={{ selected: on }}
									onPress={() => {
										setDigits(String(o / 100));
										setMessage(null);
									}}
									style={[
										styles.option,
										{ backgroundColor: on ? colors.accent : colors.surface },
									]}
								>
									<Text
										weight={500}
										style={{ color: on ? colors.onAccent : colors.text }}
									>
										{formatKobo(o, true)}
									</Text>
								</Pressable>
							);
						})}
					</View>
					<Text
						size={14}
						accessibilityLiveRegion="polite"
						style={{ color: pin.failure ? colors.danger : colors.textMuted }}
					>
						{note}
					</Text>
				</>
			)}
			<PinSheet
				visible={pin.open}
				total=""
				what=""
				subtitle={`New limit ${formatKobo(valueKobo, true)} a day`}
				message={pin.message}
				locked={pin.locked}
				busy={pin.busy}
				padKey={pin.padKey}
				onComplete={(p) => void pin.submit(p)}
				onClose={pin.close}
			/>
		</Screen>
	);
}

const styles = StyleSheet.create({
	gap: { gap: 16 },
	card: {
		borderRadius: 32,
		paddingTop: 22,
		paddingHorizontal: 20,
		paddingBottom: 24,
	},
	input: {
		height: 52,
		marginTop: 2,
		marginBottom: 14,
		padding: 0,
		fontSize: 32,
	},
	track: { height: 8, borderRadius: 4, overflow: "hidden" },
	fill: { height: 8, borderRadius: 4 },
	between: {
		marginTop: 10,
		flexDirection: "row",
		justifyContent: "space-between",
	},
	choose: { marginTop: 8 },
	grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
	option: {
		width: "48.5%",
		height: 60,
		borderRadius: 22,
		alignItems: "center",
		justifyContent: "center",
	},
});
