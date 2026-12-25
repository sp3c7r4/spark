import { useCallback, useEffect, useState } from "react";

/** `m:ss`, for example `0:42`. */
export function formatClock(seconds: number): string {
	const s = Math.max(0, Math.floor(seconds));
	return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/* @info - Works from an end time, not a tick count, because timers pause while the app is in the background and the wait must not be stretched by that. */
export function useCountdown(seconds: number) {
	const [endsAt, setEndsAt] = useState(() => Date.now() + seconds * 1000);
	const [remaining, setRemaining] = useState(seconds);

	useEffect(() => {
		const tick = () =>
			setRemaining(Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)));
		tick();
		const id = setInterval(tick, 1000);
		return () => clearInterval(id);
	}, [endsAt]);

	const restart = useCallback(
		(next = seconds) => {
			setEndsAt(Date.now() + next * 1000);
			setRemaining(next);
		},
		[seconds],
	);

	return { remaining, restart };
}
