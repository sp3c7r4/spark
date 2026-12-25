import { Share } from "react-native";

/* @info - A plain text receipt. Callers pass only what is safe to share: never the PIN and never an electricity token. */
export async function shareReceipt(lines: (string | null | undefined)[]) {
	try {
		await Share.share({ message: lines.filter(Boolean).join("\n") });
	} catch {
		// The sheet was closed or sharing is not available. Nothing to undo.
	}
}
