import { ApiError, describeWait } from "../../services/api/errors";

/** Anything thrown by an API call, as an ApiError with words safe to show. */
export function asApiError(error: unknown): ApiError {
	return error instanceof ApiError ? error : new ApiError("unknown");
}

export type LockContext = "code" | "resend" | "identity";

/** The words for a lockout, with how long to wait. */
export function lockedMessage(error: ApiError, context: LockContext): string {
	const wait = describeWait(error.retryAfterSeconds ?? 0);
	if (context === "code") return `Too many wrong codes. Try again in ${wait}.`;
	if (context === "resend") {
		return `No more codes can be sent right now. Try again in ${wait}.`;
	}
	return `Too many failed checks. Try again in ${wait}.`;
}
