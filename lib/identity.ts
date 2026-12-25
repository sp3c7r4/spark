export const BVN_LENGTH = 11;
const MIN_AGE = 18;
const MIN_YEAR = 1900;

export function isBvn(value: string): boolean {
	return /^\d{11}$/.test(value);
}

/** Shows the date as `DD / MM / YYYY` while the user types digits. */
export function formatDobInput(raw: string): string {
	const d = raw.replace(/\D/g, "").slice(0, 8);
	return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join(" / ");
}

export type DobError = "incomplete" | "invalid" | "underage";
export type DobResult =
	{ ok: true; iso: string } | { ok: false; error: DobError };

const two = (n: number) => String(n).padStart(2, "0");

/** Checks a typed date is real, in the past, and at least 18 years ago. `now` is passed in so it can be tested. */
export function parseDob(text: string, now: Date): DobResult {
	const d = text.replace(/\D/g, "");
	if (d.length !== 8) return { ok: false, error: "incomplete" };
	const day = Number(d.slice(0, 2));
	const month = Number(d.slice(2, 4));
	const year = Number(d.slice(4));
	const date = new Date(year, month - 1, day);
	const real =
		year >= MIN_YEAR &&
		date.getFullYear() === year &&
		date.getMonth() === month - 1 &&
		date.getDate() === day;
	if (!real || date > now) return { ok: false, error: "invalid" };
	const eighteen = new Date(year + MIN_AGE, month - 1, day);
	/* @info - 29 February plus 18 years can roll into March, which is the day the person counts as 18. */
	if (eighteen > now) return { ok: false, error: "underage" };
	return { ok: true, iso: `${year}-${two(month)}-${two(day)}` };
}

/** Words for the field. Nothing while the date is still being typed. */
export function dobMessage(error: DobError): string | undefined {
	if (error === "underage")
		return "You must be 18 or older to open an account.";
	if (error === "invalid") return "Enter a real date.";
	return undefined;
}
