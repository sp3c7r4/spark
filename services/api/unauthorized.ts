/* @info - The one place an unauthorized response ends the session, so screens never handle it and it fires once however many requests fail together. */
let handler: (() => void) | null = null;
let fired = false;

export function onUnauthorized(fn: () => void): void {
	handler = fn;
}

export function resetUnauthorized(): void {
	fired = false;
}

export function reportUnauthorized(): void {
	if (fired) return;
	fired = true;
	handler?.();
}
