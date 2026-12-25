import {
	amountHint,
	detectNetwork,
	digitsOnly,
	formatGroups,
	formatPhone,
	nairaDigitsToKobo,
	tokenLines,
} from "./bills";

describe("digitsOnly", () => {
	it("keeps digits and cuts to the limit", () => {
		expect(digitsOnly("0803-555 0142xx99", 11)).toBe("08035550142");
		expect(digitsOnly("abc", 11)).toBe("");
	});
});

describe("formatPhone", () => {
	it.each([
		["", ""],
		["0803", "0803"],
		["08035", "0803 5"],
		["0803555", "0803 555"],
		["08035550142", "0803 555 0142"],
	])("%s is %s", (input, text) => {
		expect(formatPhone(input)).toBe(text);
	});
});

describe("formatGroups", () => {
	it("groups by four without a trailing space", () => {
		expect(formatGroups("45120098773")).toBe("4512 0098 773");
		expect(formatGroups("4512")).toBe("4512");
		expect(formatGroups("")).toBe("");
	});
});

describe("detectNetwork", () => {
	const networks = [
		{ id: "mtn", prefixes: ["0803", "0703"] },
		{ id: "airtel", prefixes: ["0802"] },
	];
	it("finds the network from four digits", () => {
		expect(detectNetwork("08035550142", networks)?.id).toBe("mtn");
		expect(detectNetwork("0802", networks)?.id).toBe("airtel");
	});
	it("says nothing for fewer than four digits or an unknown prefix", () => {
		expect(detectNetwork("080", networks)).toBeUndefined();
		expect(detectNetwork("0999", networks)).toBeUndefined();
	});
});

describe("nairaDigitsToKobo", () => {
	it("is whole kobo", () => {
		expect(nairaDigitsToKobo("1000")).toBe(100000);
		expect(nairaDigitsToKobo("")).toBe(0);
		expect(Number.isSafeInteger(nairaDigitsToKobo("9999999"))).toBe(true);
	});
});

describe("amountHint", () => {
	it("says ok, min or balance", () => {
		expect(amountHint(100000, 5000, 24835075)).toBe("ok");
		expect(amountHint(2000, 5000, 24835075)).toBe("min");
		expect(amountHint(30000000, 5000, 24835075)).toBe("balance");
	});
	it("says ok for nothing typed yet and when the balance is unknown", () => {
		expect(amountHint(0, 5000, 24835075)).toBe("ok");
		expect(amountHint(30000000, 5000, null)).toBe("ok");
	});
	it("checks the balance before the minimum", () => {
		expect(amountHint(3000, 5000, 1000)).toBe("balance");
	});
});

describe("tokenLines", () => {
	it("splits a 20 digit token into two lines", () => {
		expect(tokenLines("44710926335811907724")).toEqual([
			"4471 0926 3358",
			"1190 7724",
		]);
	});
});
