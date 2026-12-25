import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "../../services/api";
import { describeWait } from "../../services/api/errors";
import { triesCopy } from "../login/login-screen";

/* @info - A sheet that asks for the PIN, runs one action with it, and handles the rules every PIN screen shares: a wrong PIN shows the tries left, three lock, the pad clears after a failure, and the action runs once even if the pad is pressed again. The PIN goes straight to `run` and is never kept here. */
export function usePinAction<T>(
	run: (pin: string) => Promise<T>,
	onDone: (result: T) => void,
) {
	const [open, setOpen] = useState(false);
	const [busy, setBusy] = useState(false);
	const [message, setMessage] = useState<string | null>(null);
	const [locked, setLocked] = useState(false);
	const [failure, setFailure] = useState<string | null>(null);
	const [padKey, setPadKey] = useState(0);
	const inFlight = useRef(false);
	const alive = useRef(true);
	useEffect(() => {
		alive.current = true;
		return () => {
			alive.current = false;
		};
	}, []);

	const start = useCallback(() => {
		setMessage(null);
		setFailure(null);
		setLocked(false);
		setPadKey((k) => k + 1);
		setOpen(true);
	}, []);
	const close = useCallback(() => {
		if (inFlight.current) return;
		setPadKey((k) => k + 1);
		setOpen(false);
	}, []);

	const submit = useCallback(
		async (pin: string) => {
			if (inFlight.current) return;
			inFlight.current = true;
			setBusy(true);
			setMessage(null);
			try {
				const result = await run(pin);
				if (!alive.current) return;
				setOpen(false);
				onDone(result);
			} catch (e) {
				if (!alive.current) return;
				const error = e instanceof ApiError ? e : new ApiError("unknown");
				setPadKey((k) => k + 1);
				if (error.kind === "validation" && error.triesLeft !== undefined) {
					setMessage(triesCopy(error.triesLeft));
				} else if (error.kind === "locked") {
					setLocked(true);
					setMessage(
						`Too many wrong PINs. Try again in ${describeWait(error.retryAfterSeconds ?? 0)}.`,
					);
				} else {
					setOpen(false);
					setFailure(Object.values(error.fields)[0] ?? error.userMessage);
				}
			} finally {
				inFlight.current = false;
				if (alive.current) setBusy(false);
			}
		},
		[run, onDone],
	);

	return { open, busy, message, locked, failure, padKey, start, close, submit };
}
