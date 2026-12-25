import { colors, radius, space, textSizes } from "./tokens";

function luminance(hex: string): number {
	const [r, g, b] = [1, 3, 5].map((i) => {
		const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
		return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
	const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
	return (hi + 0.05) / (lo + 0.05);
}

describe("colour tokens", () => {
	it("matches the canvas light values", () => {
		expect(colors.light).toMatchObject({
			text: "#0B0B0C",
			surface: "#FFFFFF",
			surfaceSubtle: "#F1F1ED",
			textMuted: "#63635F",
			hairline: "#B9B9B6",
		});
	});
	it("matches the canvas dark values", () => {
		expect(colors.dark).toMatchObject({
			background: "#0B0B0C",
			text: "#F6F6F3",
			textMuted: "#A3A3A0",
			surface: "#171719",
			surfaceSubtle: "#242427",
			hairline: "#252528",
		});
	});
	it("shares accents across themes", () => {
		for (const scheme of ["light", "dark"] as const) {
			expect(colors[scheme]).toMatchObject({
				accent: "#FDCB05",
				danger: "#D92D3A",
				success: "#118A4E",
				info: "#3B82F6",
			});
		}
	});
	it("keeps text at 4.5:1 on its backgrounds in both themes", () => {
		for (const scheme of ["light", "dark"] as const) {
			const c = colors[scheme];
			for (const fg of [c.text, c.textMuted]) {
				for (const bg of [c.background, c.surface, c.surfaceSubtle]) {
					expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
				}
			}
			expect(contrast(c.onAccent, c.accent)).toBeGreaterThanOrEqual(4.5);
		}
	});
});

describe("soft tokens", () => {
	it("has the soft page background and button fill per theme", () => {
		expect(colors.light).toMatchObject({
			backgroundSoft: "#F4F4F1",
			fillSoft: "#E2E2DD",
		});
		expect(colors.dark).toMatchObject({
			backgroundSoft: "#0B0B0C",
			fillSoft: "#2B2B2E",
		});
	});
	it("keeps text readable on the soft tokens", () => {
		for (const scheme of ["light", "dark"] as const) {
			const c = colors[scheme];
			expect(contrast(c.text, c.backgroundSoft)).toBeGreaterThanOrEqual(4.5);
			expect(contrast(c.textMuted, c.backgroundSoft)).toBeGreaterThanOrEqual(
				4.5,
			);
			expect(contrast(c.text, c.fillSoft)).toBeGreaterThanOrEqual(4.5);
		}
	});
});

describe("scales", () => {
	it("uses the canvas radii, spacing base and type sizes", () => {
		expect(Object.values(radius)).toEqual([6, 12, 22, 28, 32, 36]);
		expect(space[1]).toBe(4);
		expect(textSizes).toEqual([12, 14, 16, 18, 20, 22, 24, 26, 28, 32, 34]);
	});
});
