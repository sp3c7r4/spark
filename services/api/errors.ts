export type ApiErrorKind =
	| "network"
	| "timeout"
	| "unauthorized"
	| "validation"
	| "rejected"
	| "unavailable"
	| "unknown";

/* @info - Plain words for the user. Raw server text never goes in here. */
const defaultMessages: Record<ApiErrorKind, string> = {
	network: "No connection. Check your internet and try again.",
	timeout: "This is taking longer than expected. Please try again.",
	unauthorized: "Your session has ended. Please log in again.",
	validation: "Please check the details and try again.",
	rejected: "We could not complete this request.",
	unavailable:
		"This service is not available right now. Please try again soon.",
	unknown: "Something went wrong. Please try again.",
};

export class ApiError extends Error {
	readonly kind: ApiErrorKind;
	readonly userMessage: string;
	readonly fields: Record<string, string>;

	constructor(
		kind: ApiErrorKind,
		userMessage?: string,
		options: { fields?: Record<string, string> } = {},
	) {
		super(kind);
		this.name = "ApiError";
		this.kind = kind;
		this.userMessage = userMessage ?? defaultMessages[kind];
		this.fields = options.fields ?? {};
	}
}
