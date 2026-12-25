export const INACTIVITY_MS = 5 * 60 * 1000;

/* @info - Checks wall-clock time as well as a timer, because timers pause while the app is in the background and idle time must not be extended by that. */
export function createInactivityTimer(
	timeoutMs: number,
	onTimeout: () => void,
) {
	let handle: ReturnType<typeof setTimeout> | null = null;
	let last = 0;
	let running = false;

	const fire = () => {
		stop();
		onTimeout();
	};

	function stop() {
		running = false;
		if (handle) clearTimeout(handle);
		handle = null;
	}

	return {
		touch() {
			running = true;
			last = Date.now();
			if (handle) clearTimeout(handle);
			handle = setTimeout(fire, timeoutMs);
		},
		checkNow() {
			if (running && Date.now() - last >= timeoutMs) fire();
		},
		stop,
	};
}
