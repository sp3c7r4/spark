const NATIONAL_DIGITS = 10;

/* @info - Pulls the 10 national digits out of whatever the user typed or pasted: a leading 0 or 234 is dropped, letters are ignored. */
function nationalDigits(raw: string): string {
	let digits = raw.replace(/\D/g, "");
	if (digits.startsWith("234") && digits.length > NATIONAL_DIGITS) {
		digits = digits.slice(3);
	}
	if (digits.startsWith("0")) digits = digits.slice(1);
	return digits.slice(0, NATIONAL_DIGITS);
}

/** Groups as 3, 3 and 4 digits while the user types, for example `803 555 0142`. */
export function formatPhoneInput(raw: string): string {
	const d = nationalDigits(raw);
	return [d.slice(0, 3), d.slice(3, 6), d.slice(6)].filter(Boolean).join(" ");
}

export type ParsedPhone = { e164: string; national: string };

/** A Nigerian mobile number: 10 digits that start with 7, 8 or 9. The server is still the authority. */
export function parsePhone(raw: string): ParsedPhone | null {
	const national = nationalDigits(raw);
	if (!/^[789]\d{9}$/.test(national)) return null;
	return { e164: `+234${national}`, national };
}

/** `+2348035550142` as `0803 555 0142`. */
export function displayPhone(e164: string): string {
	const national = e164.replace(/^\+234/, "");
	return `0${national.slice(0, 3)} ${national.slice(3, 6)} ${national.slice(6)}`;
}
