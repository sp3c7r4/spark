import { ApiError } from "./errors";
import { createMockApi, type MockOptions } from "./mock";
import type { ApiClient } from "./types";
import { reportUnauthorized } from "./unauthorized";

export type ApiMode = "mock" | "live";

type Options = {
	mode: ApiMode;
	isDev: boolean;
	mock?: MockOptions;
	/** Lets tests supply a prepared adapter. */
	adapter?: ApiClient;
};

/* @info - Wraps every call so an unauthorized reply ends the session through one handler, however many requests fail together. */
function guard<T extends object>(group: T): T {
	const wrapped: Record<string, unknown> = {};
	for (const [name, fn] of Object.entries(group)) {
		if (typeof fn === "object" && fn !== null) {
			wrapped[name] = guard(fn);
			continue;
		}
		wrapped[name] = async (...args: unknown[]) => {
			try {
				return await (fn as (...a: unknown[]) => Promise<unknown>)(...args);
			} catch (error) {
				if (error instanceof ApiError && error.kind === "unauthorized") {
					reportUnauthorized();
				}
				throw error;
			}
		};
	}
	return wrapped as T;
}

export function createApi({ mode, isDev, mock, adapter }: Options): ApiClient {
	if (mode === "mock" && !isDev) {
		throw new Error("The mock API cannot run in a production build.");
	}
	if (mode === "live") {
		throw new Error("The live API adapter is not built yet.");
	}
	const base = adapter ?? createMockApi(mock).api;
	return {
		auth: guard(base.auth),
		account: guard(base.account),
		transfers: guard(base.transfers),
		chat: guard(base.chat),
		limits: guard(base.limits),
		bills: guard(base.bills),
		notifications: guard(base.notifications),
		payments: guard(base.payments),
	};
}

let shared: ApiClient | null = null;

/** The app-wide client. Mode comes from EXPO_PUBLIC_API_MODE and defaults to mock. */
export function getApi(): ApiClient {
	if (!shared) {
		const mode = process.env.EXPO_PUBLIC_API_MODE === "live" ? "live" : "mock";
		shared = createApi({ mode, isDev: __DEV__ });
	}
	return shared;
}

export { ApiError } from "./errors";
export type * from "./types";
