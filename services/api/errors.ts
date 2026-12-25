export type ApiErrorKind =
	| "network"
	| "timeout"
	| "unauthorized"
	| "validation"
	| "rejected"
	| "locked"
	| "unavailable"
	| "unknown";

/* @info - Plain words for the user. Raw server text never goes in here. */
const defaultMessages: Record<ApiErrorKind, string> = {
	network: "No connection. Check your internet and try again.",
	timeout: "This is taking longer than expected. Please try again.",
	unauthorized: "Your session has ended. Please log in again.",
	validation: "Please check the details and try again.",
	rejected: "We could not complete this request.",
	locked: "Too many attempts. Please try again later.",
	unavailable:
		"This service is not available right now. Please try again soon.",
	unknown: "Something went wrong. Please try again.",
};

export class ApiError extends Error {
	readonly kind: ApiErrorKind;
	readonly userMessage: string;
	readonly fields: Record<string, string>;
	/** For `locked`: how long to wait, in seconds. */
	readonly retryAfterSeconds?: number;
	/** For a wrong PIN: how many tries are left before a lockout. */
	readonly triesLeft?: number;

	constructor(
		kind: ApiErrorKind,
		userMessage?: string,
		options: {
			fields?: Record<string, string>;
			retryAfterSeconds?: number;
			triesLeft?: number;
		} = {},
	) {
		super(kind);
		this.name = "ApiError";
		this.kind = kind;
		this.userMessage = userMessage ?? defaultMessages[kind];
		this.fields = options.fields ?? {};
		this.retryAfterSeconds = options.retryAfterSeconds;
		this.triesLeft = options.triesLeft;
	}
}

/** A wait in plain words for a lockout, such as "15 minutes". */
export function describeWait(seconds: number): string {
	if (!(seconds > 0)) return "a little while";
	if (seconds < 60) return "less than a minute";
	if (seconds >= 3600 && seconds % 3600 === 0) {
		const hours = seconds / 3600;
		return hours === 1 ? "1 hour" : `${hours} hours`;
	}
	const minutes = Math.ceil(seconds / 60);
	return minutes === 1 ? "1 minute" : `${minutes} minutes`;
}
