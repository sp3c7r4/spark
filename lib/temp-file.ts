import { File } from "expo-file-system";

/** Recordings and photos are deleted as soon as they have been used. A file that is already gone is fine. */
export function deleteQuietly(uri: string | null | undefined) {
	if (!uri) return;
	try {
		new File(uri).delete();
	} catch {
		// Nothing to do: the cache folder is cleared by the system anyway.
	}
}
