/** `3104882651` as `310 488 2651`. */
export function formatAccountNumber(number: string): string {
	return [number.slice(0, 3), number.slice(3, 6), number.slice(6)]
		.filter(Boolean)
		.join(" ");
}
