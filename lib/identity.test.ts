import { dobMessage, formatDobInput, isBvn, parseDob } from "./identity";

const now = new Date(2026, 11, 25);

describe("isBvn", () => {
	it("needs exactly 11 digits", () => {
		expect(isBvn("22222222222")).toBe(true);
		expect(isBvn("2222222222")).toBe(false);
		expect(isBvn("222222222222")).toBe(false);
		expect(isBvn("2222222222a")).toBe(false);
	});
});

describe("formatDobInput", () => {
	it.each([
		["1", "1"],
		["12", "12"],
		["120", "12 / 0"],
		["1204", "12 / 04"],
		["12041", "12 / 04 / 1"],
		["12041995", "12 / 04 / 1995"],
		["12 / 04 / 1995", "12 / 04 / 1995"],
		["12041995999", "12 / 04 / 1995"],
		["1a2", "12"],
		["", ""],
	])("turns %j into %j", (raw, shown) => {
		expect(formatDobInput(raw)).toBe(shown);
	});
});

describe("parseDob", () => {
	it("gives an ISO date for a real date of someone 18 or over", () => {
		expect(parseDob("12 / 04 / 1995", now)).toEqual({
			ok: true,
			iso: "1995-04-12",
		});
		expect(parseDob("29 / 02 / 2000", now)).toEqual({
			ok: true,
			iso: "2000-02-29",
		});
	});
	it("accepts someone who turns 18 today and refuses someone a day short", () => {
		expect(parseDob("25 / 12 / 2008", now).ok).toBe(true);
		expect(parseDob("26 / 12 / 2008", now)).toEqual({
			ok: false,
			error: "underage",
		});
	});
	it("refuses dates that do not exist", () => {
		expect(parseDob("31 / 02 / 1995", now)).toEqual({
			ok: false,
			error: "invalid",
		});
		expect(parseDob("29 / 02 / 2001", now)).toEqual({
			ok: false,
			error: "invalid",
		});
		expect(parseDob("00 / 10 / 1995", now)).toEqual({
			ok: false,
			error: "invalid",
		});
		expect(parseDob("10 / 13 / 1995", now)).toEqual({
			ok: false,
			error: "invalid",
		});
	});
	it("refuses the future and years before 1900", () => {
		expect(parseDob("01 / 01 / 2030", now)).toEqual({
			ok: false,
			error: "invalid",
		});
		expect(parseDob("01 / 01 / 1850", now)).toEqual({
			ok: false,
			error: "invalid",
		});
	});
	it("says incomplete until all eight digits are there", () => {
		expect(parseDob("12 / 04 / 199", now)).toEqual({
			ok: false,
			error: "incomplete",
		});
		expect(parseDob("", now)).toEqual({ ok: false, error: "incomplete" });
	});
});

describe("dobMessage", () => {
	it("explains underage and invalid but stays quiet while typing", () => {
		expect(dobMessage("underage")).toBe(
			"You must be 18 or older to open an account.",
		);
		expect(dobMessage("invalid")).toBe("Enter a real date.");
		expect(dobMessage("incomplete")).toBeUndefined();
	});
});
