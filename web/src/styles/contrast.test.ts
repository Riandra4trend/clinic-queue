import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { contrastRatio, readColorTokens } from "./contrast.ts";

const TOKENS_FILE = join(dirname(fileURLToPath(import.meta.url)), "tokens.css");
const tokens = readColorTokens(readFileSync(TOKENS_FILE, "utf8"));

const color = (name: string): string => {
	const value = tokens[name];
	if (value === undefined) {
		throw new Error(`Missing colour token ${name}`);
	}
	return value;
};

type TPair = readonly [string, string];

const TEXT_TOKENS: readonly string[] = [
	"ink",
	"ink-muted",
	"teal",
	"teal-strong",
	"amber",
	"amber-ink",
	"danger",
];
const LIGHT_BACKGROUNDS: readonly string[] = [
	"mist",
	"surface",
	"teal-soft",
	"coral-soft",
	"amber-soft",
	"danger-soft",
];
const AMBER_KEPT_OFF: readonly TPair[] = [
	["amber", "teal-soft"],
	["amber", "coral-soft"],
];
const WHITE_ON_FILLS: readonly TPair[] = [
	["surface", "teal"],
	["surface", "teal-strong"],
	["surface", "ink"],
];

const isKeptOff = ([text, background]: TPair): boolean =>
	A.some(
		AMBER_KEPT_OFF,
		([offText, offBackground]: TPair): boolean => offText === text && offBackground === background,
	);

const TEXT_PAIRS: readonly TPair[] = A.concat(
	A.reject(
		A.flat(
			A.map(TEXT_TOKENS, (text: string): readonly TPair[] =>
				A.map(LIGHT_BACKGROUNDS, (background: string): TPair => [text, background]),
			),
		),
		isKeptOff,
	),
	WHITE_ON_FILLS,
);

const TV_PAIRS: readonly TPair[] = [
	["tv-text", "tv-bg"],
	["tv-muted", "tv-bg"],
	["tv-text", "tv-card"],
	["tv-muted", "tv-card"],
	["tv-notice", "tv-bg"],
	["tv-bg", "tv-text"],
	["ink", "surface"],
	["surface", "teal-strong"],
];

const BOUNDARY_PAIRS: readonly TPair[] = [
	["line-strong", "surface"],
	["coral", "surface"],
];

describe("Calm care colour tokens", (): void => {
	it("defines the brief's brand colours exactly", (): void => {
		expect(color("teal")).toBe("#0f766e");
		expect(color("mist")).toBe("#f0fdfa");
		expect(color("ink")).toBe("#134e4a");
		expect(color("coral")).toBe("#e8505b");
		expect(color("amber")).toBe("#b45309");
		expect(color("surface")).toBe("#ffffff");
	});

	it("keeps every text colour on every light background at 4.5:1 or more", (): void => {
		expect(A.length(TEXT_PAIRS)).toBe(43);
		A.forEach(TEXT_PAIRS, ([text, background]: TPair): void => {
			expect(
				contrastRatio(color(text), color(background)),
				`${text} on ${background}`,
			).toBeGreaterThanOrEqual(4.5);
		});
	});

	it("keeps every TV pair at 7:1 or more", (): void => {
		A.forEach(TV_PAIRS, ([text, background]: TPair): void => {
			expect(
				contrastRatio(color(text), color(background)),
				`${text} on ${background}`,
			).toBeGreaterThanOrEqual(7);
		});
	});

	it("keeps control borders and the your-turn marker at 3:1 or more", (): void => {
		A.forEach(BOUNDARY_PAIRS, ([mark, background]: TPair): void => {
			expect(
				contrastRatio(color(mark), color(background)),
				`${mark} on ${background}`,
			).toBeGreaterThanOrEqual(3);
		});
	});

	it("never uses coral for text, because it falls below 4.5:1 on light surfaces", (): void => {
		expect(contrastRatio(color("coral"), color("surface"))).toBeLessThan(4.5);
	});

	it("keeps amber text off the teal and coral tints, the only light backgrounds where it falls short", (): void => {
		A.forEach(AMBER_KEPT_OFF, ([text, background]: TPair): void => {
			expect(contrastRatio(color(text), color(background)), `${text} on ${background}`).toBeLessThan(4.5);
		});
	});
});
