import { resolveScheme } from "./scheme";

describe("resolveScheme", () => {
	it("follows the device in system mode", () => {
		expect(resolveScheme("system", "dark")).toBe("dark");
		expect(resolveScheme("system", "light")).toBe("light");
	});
	it("falls back to light when the device gives nothing", () => {
		expect(resolveScheme("system", null)).toBe("light");
	});
	it("lets an explicit choice override the device", () => {
		expect(resolveScheme("light", "dark")).toBe("light");
		expect(resolveScheme("dark", "light")).toBe("dark");
	});
});
