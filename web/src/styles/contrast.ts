import { A, D } from "@mobily/ts-belt";

const LINEAR_THRESHOLD = 0.03928;
const LINEAR_DIVISOR = 12.92;
const GAMMA_OFFSET = 0.055;
const GAMMA_DIVISOR = 1.055;
const GAMMA = 2.4;
const FLARE = 0.05;
const RED = 0.2126;
const GREEN = 0.7152;
const BLUE = 0.0722;
const HEX_RADIX = 16;
const CHANNEL_MAX = 255;
const TOKEN_PATTERN = /--color-([a-z-]+):\s*(#[0-9a-f]{6});/gi;

const channel = (hex: string, offset: number): number => {
	const value = Number.parseInt(hex.slice(offset, offset + 2), HEX_RADIX) / CHANNEL_MAX;
	return value <= LINEAR_THRESHOLD
		? value / LINEAR_DIVISOR
		: ((value + GAMMA_OFFSET) / GAMMA_DIVISOR) ** GAMMA;
};

export const luminance = (hex: string): number =>
	RED * channel(hex, 1) + GREEN * channel(hex, 3) + BLUE * channel(hex, 5);

export const contrastRatio = (foreground: string, background: string): number => {
	const [lighter = 0, darker = 0] = A.sort(
		[luminance(foreground), luminance(background)],
		(left: number, right: number): number => right - left,
	);
	return (lighter + FLARE) / (darker + FLARE);
};

export const readColorTokens = (css: string): Readonly<Record<string, string>> =>
	D.fromPairs(
		A.map(Array.from(css.matchAll(TOKEN_PATTERN)), (match: RegExpMatchArray): readonly [string, string] => [
			match[1] ?? "",
			(match[2] ?? "").toLowerCase(),
		]),
	);
