import { displayPhone, formatPhoneInput, parsePhone } from "./phone";

describe("formatPhoneInput", () => {
	it.each([
		["08035550142", "803 555 0142"],
		["8035550142", "803 555 0142"],
		["+234 803 555 0142", "803 555 0142"],
		["2348035550142", "803 555 0142"],
		["803", "803"],
		["8035", "803 5"],
		["803555", "803 555"],
		["8035550", "803 555 0"],
		["80a3-5", "803 5"],
		["803555014299", "803 555 0142"],
		["", ""],
		["0", ""],
	])("turns %j into %j", (raw, shown) => {
		expect(formatPhoneInput(raw)).toBe(shown);
	});
});

describe("parsePhone", () => {
	it("accepts ten digits starting with 7, 8 or 9 and gives E.164", () => {
		expect(parsePhone("803 555 0142")).toEqual({
			e164: "+2348035550142",
			national: "8035550142",
		});
		expect(parsePhone("0703 555 0142")?.e164).toBe("+2347035550142");
		expect(parsePhone("9035550142")?.e164).toBe("+2349035550142");
	});
	it("refuses short numbers and numbers not starting with 7, 8 or 9", () => {
		expect(parsePhone("803 555 014")).toBeNull();
		expect(parsePhone("123 456 7890")).toBeNull();
		expect(parsePhone("")).toBeNull();
	});
});

describe("displayPhone", () => {
	it("shows a number the way people write it", () => {
		expect(displayPhone("+2348035550142")).toBe("0803 555 0142");
	});
});
