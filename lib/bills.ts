/* @info - Small pure helpers for the bill screens. The prices, minimums and prefixes themselves come from the API catalog. */

export const PHONE_LENGTH = 11;
export const METER_LENGTH = 11;
export const ACCOUNT_LENGTH = 10;

/** Keeps digits only, up to `max`. */
export function digitsOnly(text: string, max: number): string {
	return text.replace(/\D/g, "").slice(0, max);
}

/** `08035550142` as `0803 555 0142`. Also works while it is being typed. */
export function formatPhone(digits: string): string {
	const m = /^(\d{0,4})(\d{0,3})(\d{0,4})/.exec(digits);
	return [m?.[1], m?.[2], m?.[3]].filter(Boolean).join(" ");
}

/** `45120098773` as `4512 0098 773`. */
export function formatGroups(digits: string): string {
	return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
}

/** Which network a phone number belongs to, from the first four digits. */
export function detectNetwork<T extends { id: string; prefixes: string[] }>(
	phone: string,
	networks: T[],
): T | undefined {
	if (phone.length < 4) return undefined;
	const head = phone.slice(0, 4);
	return networks.find((n) => n.prefixes.includes(head));
}

/** A naira amount typed as digits, as whole kobo. Zero when empty. */
export function nairaDigitsToKobo(digits: string): number {
	return digits === "" ? 0 : Number(digits) * 100;
}

/** Whole kobo as the naira digits the amount field holds. */
export function koboToNairaDigits(kobo: number): string {
	return String(kobo / 100);
}

export type AmountHint = "ok" | "min" | "balance";

/* @info - Only a hint for the form. The payment call is the one that decides. */
export function amountHint(
	amountKobo: number,
	minKobo: number,
	balanceKobo: number | null,
): AmountHint {
	if (balanceKobo !== null && amountKobo > balanceKobo) return "balance";
	if (amountKobo > 0 && amountKobo < minKobo) return "min";
	return "ok";
}

/** `44710926335811907724` as two lines: `4471 0926 3358` and `1190 7724`. */
export function tokenLines(token: string): [string, string] {
	const spaced = formatGroups(token);
	const groups = spaced.split(" ");
	return [groups.slice(0, 3).join(" "), groups.slice(3).join(" ")];
}
