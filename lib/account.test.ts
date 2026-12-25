import { formatAccountNumber } from "./account";

describe("formatAccountNumber", () => {
	it("groups a 10 digit number as 3, 3 and 4", () => {
		expect(formatAccountNumber("3104882651")).toBe("310 488 2651");
	});
	it("copes with a short value", () => {
		expect(formatAccountNumber("310")).toBe("310");
		expect(formatAccountNumber("")).toBe("");
	});
});
