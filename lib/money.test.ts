import {
	formatKobo,
	formatSignedKobo,
	parseNairaToKobo,
	sanitizeAmountInput,
	splitKobo,
} from "./money";

describe("formatKobo", () => {
	it("formats a balance with separators and two decimals", () => {
		expect(formatKobo(24835075)).toBe("₦248,350.75");
	});
	it("keeps two decimals on whole naira", () => {
		expect(formatKobo(500000)).toBe("₦5,000.00");
		expect(formatKobo(0)).toBe("₦0.00");
	});
	it("pads kobo under ten", () => {
		expect(formatKobo(5)).toBe("₦0.05");
	});
	it("formats millions", () => {
		expect(formatKobo(123456789012)).toBe("₦1,234,567,890.12");
	});
	it("rejects non-integer kobo", () => {
		expect(() => formatKobo(10.5)).toThrow(TypeError);
	});
});

describe("splitKobo", () => {
	it("splits whole and fraction for the balance display", () => {
		expect(splitKobo(24835075)).toEqual({ whole: "248,350", fraction: ".75" });
		expect(splitKobo(500000)).toEqual({ whole: "5,000", fraction: ".00" });
	});
});

describe("formatSignedKobo", () => {
	it("shows a plus for money in and a minus for money out", () => {
		expect(formatSignedKobo(2500000)).toBe("+₦25,000.00");
		expect(formatSignedKobo(-500000)).toBe("-₦5,000.00");
	});
});

describe("parseNairaToKobo", () => {
	it("converts exactly, with no float error", () => {
		expect(parseNairaToKobo("20,000.10")).toEqual({ ok: true, kobo: 2000010 });
		expect(parseNairaToKobo("0.07")).toEqual({ ok: true, kobo: 7 });
		expect(parseNairaToKobo("19.99")).toEqual({ ok: true, kobo: 1999 });
		expect(parseNairaToKobo("1.1")).toEqual({ ok: true, kobo: 110 });
	});
	it("accepts the naira sign and spaces", () => {
		expect(parseNairaToKobo("₦ 5,000")).toEqual({ ok: true, kobo: 500000 });
	});
	it("rejects bad input without throwing", () => {
		expect(parseNairaToKobo("")).toEqual({ ok: false, reason: "empty" });
		expect(parseNairaToKobo("   ")).toEqual({ ok: false, reason: "empty" });
		expect(parseNairaToKobo("abc")).toEqual({ ok: false, reason: "invalid" });
		expect(parseNairaToKobo("1.2.3")).toEqual({ ok: false, reason: "invalid" });
		expect(parseNairaToKobo("-5")).toEqual({ ok: false, reason: "negative" });
		expect(parseNairaToKobo("1.234")).toEqual({ ok: false, reason: "invalid" });
	});
	it("rejects amounts beyond the safe range", () => {
		expect(parseNairaToKobo("99999999999999999")).toEqual({
			ok: false,
			reason: "too_large",
		});
	});
});

describe("sanitizeAmountInput", () => {
	it("ignores a third decimal digit", () => {
		expect(sanitizeAmountInput("20000.101")).toBe("20000.10");
	});
	it("keeps one dot and only digits", () => {
		expect(sanitizeAmountInput("1a2.3.4")).toBe("12.3");
	});
	it("drops leading zeros but keeps a single zero", () => {
		expect(sanitizeAmountInput("007")).toBe("7");
		expect(sanitizeAmountInput("0.5")).toBe("0.5");
	});
});

describe("compact amounts", () => {
	it("drops .00 and keeps real pence", () => {
		expect(formatKobo(2_500_000, true)).toBe("₦25,000");
		expect(formatKobo(24_835_075, true)).toBe("₦248,350.75");
		expect(formatSignedKobo(-1_506_000, true)).toBe("-₦15,060");
		expect(formatSignedKobo(2_500_000, true)).toBe("+₦25,000");
		expect(formatKobo(2_500_000)).toBe("₦25,000.00");
	});
});
