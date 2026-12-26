import {
	RecordingPresets,
	requestRecordingPermissionsAsync,
	setAudioModeAsync,
	useAudioRecorder,
} from "expo-audio";
import { useCallback, useEffect, useRef, useState } from "react";
import { deleteQuietly } from "../../lib/temp-file";

export const MAX_RECORDING_SECONDS = 60;

export type Recording = { uri: string; durationMs: number };

/* @info - Records the user's voice to a file in the cache folder. The file is deleted by whoever takes it (after upload) or by `cancel`, and on unmount. Nothing is logged. */
export function useVoice() {
	const recorder = useAudioRecorder(RecordingPresets.LOW_QUALITY);
	const [seconds, setSeconds] = useState(0);
	const startedAt = useRef(0);
	const active = useRef(false);
	const timer = useRef<ReturnType<typeof setInterval> | null>(null);

	const stopTimer = useCallback(() => {
		if (timer.current) clearInterval(timer.current);
		timer.current = null;
	}, []);

	const start = useCallback(async (): Promise<"ok" | "denied" | "error"> => {
		try {
			const { granted } = await requestRecordingPermissionsAsync();
			if (!granted) return "denied";
			await setAudioModeAsync({
				allowsRecording: true,
				playsInSilentMode: true,
			});
			await recorder.prepareToRecordAsync();
			recorder.record();
			active.current = true;
			startedAt.current = Date.now();
			setSeconds(0);
			timer.current = setInterval(
				() => setSeconds(Math.floor((Date.now() - startedAt.current) / 1000)),
				250,
			);
			return "ok";
		} catch {
			return "error";
		}
	}, [recorder]);

	/** Ends the recording and hands over the file. The caller deletes it. */
	const stop = useCallback(async (): Promise<Recording | null> => {
		if (!active.current) return null;
		active.current = false;
		stopTimer();
		// Clamped: the 60 second auto stop lands a few ms past the limit, and the service refuses over 60 s.
		const durationMs = Math.min(
			Date.now() - startedAt.current,
			MAX_RECORDING_SECONDS * 1000,
		);
		try {
			await recorder.stop();
		} catch {
			return null;
		}
		const uri = recorder.uri;
		return uri ? { uri, durationMs } : null;
	}, [recorder, stopTimer]);

	/** Throws the recording away and deletes the file. */
	const cancel = useCallback(async () => {
		const was = active.current;
		active.current = false;
		stopTimer();
		if (was) {
			try {
				await recorder.stop();
			} catch {
				// Already stopped.
			}
		}
		deleteQuietly(recorder.uri);
	}, [recorder, stopTimer]);

	useEffect(
		() => () => {
			const was = active.current;
			active.current = false;
			stopTimer();
			if (was) void recorder.stop().catch(() => undefined);
			deleteQuietly(recorder.uri);
		},
		[recorder, stopTimer],
	);

	return { seconds, start, stop, cancel };
}
