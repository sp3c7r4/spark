import { isWeakPin, PIN_LENGTH } from "./pin";

describe("isWeakPin", () => {
	it.each([
		"0000",
		"1111",
		"9999",
		"1234",
		"0123",
		"6789",
		"4321",
		"9876",
		"3210",
	])("refuses %s", (pin) => {
		expect(isWeakPin(pin)).toBe(true);
	});
	it.each(["2705", "1357", "1212", "1235", "9870", "8008", "5051"])(
		"accepts %s",
		(pin) => {
			expect(isWeakPin(pin)).toBe(false);
		},
	);
	it("uses four digits", () => {
		expect(PIN_LENGTH).toBe(4);
	});
});
