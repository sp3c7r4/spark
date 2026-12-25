/* @info - Money is whole kobo (an integer), never a float. Strings are parsed digit by digit so 19.99 never goes through floating point. */

const MAX_WHOLE_DIGITS = 15;

export type ParseResult =
	| { ok: true; kobo: number }
	| { ok: false; reason: "empty" | "invalid" | "negative" | "too_large" };

function assertKobo(kobo: number): void {
	if (!Number.isSafeInteger(kobo)) {
		throw new TypeError(`Amount must be a whole number of kobo, got ${kobo}`);
	}
}

function group(whole: number): string {
	return String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function splitKobo(kobo: number): { whole: string; fraction: string } {
	assertKobo(kobo);
	const abs = Math.abs(kobo);
	const fraction = String(abs % 100).padStart(2, "0");
	return { whole: group(Math.trunc(abs / 100)), fraction: `.${fraction}` };
}

/* @info - `compact` drops ".00" so round amounts read as ₦25,000, as the Home and Notifications boards show them. */
export function formatKobo(kobo: number, compact = false): string {
	const { whole, fraction } = splitKobo(kobo);
	const pence = compact && fraction === ".00" ? "" : fraction;
	return `${kobo < 0 ? "-" : ""}₦${whole}${pence}`;
}

export function formatSignedKobo(kobo: number, compact = false): string {
	const text = formatKobo(Math.abs(kobo), compact);
	if (kobo > 0) return `+${text}`;
	return kobo < 0 ? `-${text}` : text;
}

export function parseNairaToKobo(input: string): ParseResult {
	const text = input.replace(/[₦,\s]/g, "");
	if (text === "") return { ok: false, reason: "empty" };
	if (text.startsWith("-")) return { ok: false, reason: "negative" };
	const match = /^(\d*)(?:\.(\d{0,2}))?$/.exec(text);
	if (!match || (match[1] === "" && !match[2])) {
		return { ok: false, reason: "invalid" };
	}
	const whole = match[1].replace(/^0+(?=\d)/, "") || "0";
	if (whole.length > MAX_WHOLE_DIGITS)
		return { ok: false, reason: "too_large" };
	const kobo = Number(whole) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
	if (!Number.isSafeInteger(kobo)) return { ok: false, reason: "too_large" };
	return { ok: true, kobo };
}

/** Cleans what the user types in an amount field: digits, one dot, at most two decimals. */
export function sanitizeAmountInput(text: string): string {
	const [head = "", fraction] = text.replace(/[^\d.]/g, "").split(".");
	const whole = head.replace(/^0+(?=\d)/, "");
	if (fraction === undefined) return whole;
	return `${whole}.${fraction.slice(0, 2)}`;
}
