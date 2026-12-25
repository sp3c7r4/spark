import { randomUUID } from "expo-crypto";

/* @info - Create one key per user attempt and reuse it on every retry of that attempt. A new attempt gets a new key. */
export function newIdempotencyKey(): string {
	return randomUUID();
}
