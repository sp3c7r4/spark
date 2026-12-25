export const PIN_LENGTH = 4;

/** Four equal digits, or four digits in a straight run up or down. Same rule as the canvas. */
export function isWeakPin(pin: string): boolean {
	return (
		/^(\d)\1{3}$/.test(pin) ||
		"0123456789".includes(pin) ||
		"9876543210".includes(pin)
	);
}
