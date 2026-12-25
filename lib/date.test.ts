import {
	clock,
	dateTime,
	dayLabel,
	greeting,
	groupByDay,
	initials,
} from "./date";

const at = (y: number, m: number, d: number, h = 12, min = 0) =>
	new Date(y, m - 1, d, h, min);

describe("greeting", () => {
	it.each([
		[0, "Good morning"],
		[11, "Good morning"],
		[12, "Good afternoon"],
		[16, "Good afternoon"],
		[17, "Good evening"],
		[23, "Good evening"],
	])("at %i:00 says %s", (hour, text) => {
		expect(greeting(at(2026, 12, 25, hour))).toBe(text);
	});
});

describe("dayLabel", () => {
	const now = at(2026, 12, 25, 9);
	it("says Today and Yesterday by calendar day, not by 24 hours", () => {
		expect(dayLabel(at(2026, 12, 25, 0, 1).toISOString(), now)).toBe("Today");
		expect(dayLabel(at(2026, 12, 24, 23, 59).toISOString(), now)).toBe(
			"Yesterday",
		);
	});
	it("spells out older days", () => {
		expect(dayLabel(at(2026, 12, 22, 16, 55).toISOString(), now)).toBe(
			"Tuesday, 22 December",
		);
	});
});

describe("clock", () => {
	it.each([
		[17, 42, "5:42 PM"],
		[0, 5, "12:05 AM"],
		[12, 0, "12:00 PM"],
		[9, 14, "9:14 AM"],
	])("%i:%i is %s", (h, m, text) => {
		expect(clock(at(2026, 12, 25, h, m).toISOString())).toBe(text);
	});
});

describe("groupByDay", () => {
	it("groups neighbours that share a day and keeps the order", () => {
		const now = at(2026, 12, 25, 18);
		const items = [
			{ id: "a", t: at(2026, 12, 25, 17).toISOString() },
			{ id: "b", t: at(2026, 12, 25, 9).toISOString() },
			{ id: "c", t: at(2026, 12, 24, 19).toISOString() },
		];
		const groups = groupByDay(items, (i) => i.t, now);
		expect(groups.map((g) => g.label)).toEqual(["Today", "Yesterday"]);
		expect(groups[0]?.items.map((i) => i.id)).toEqual(["a", "b"]);
	});
});

describe("initials", () => {
	it("uses the first two words", () => {
		expect(initials("Satar Sarafa")).toBe("SS");
		expect(initials("Chidi")).toBe("C");
		expect(initials("  ada  lovelace  king ")).toBe("AL");
		expect(initials("")).toBe("");
	});
});

describe("dateTime", () => {
	it("spells the date and the time", () => {
		expect(dateTime(at(2026, 12, 25, 17, 42).toISOString())).toBe(
			"25 Dec 2026, 5:42 PM",
		);
		expect(dateTime(at(2026, 1, 3, 0, 5).toISOString())).toBe(
			"3 Jan 2026, 12:05 AM",
		);
	});
});
