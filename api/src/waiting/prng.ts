import { A } from "@mobily/ts-belt";

export type TRandom = () => number;

const FNV_OFFSET = 0x811c9dc5;
const FNV_PRIME = 0x01000193;
const UINT32 = 0x1_0000_0000;
const MULBERRY_INCREMENT = 0x6d2b79f5;

export const hashSeed = (text: string): number =>
	A.reduce(Array.from(text), FNV_OFFSET, (hash: number, char: string): number =>
		Math.imul(hash ^ (char.codePointAt(0) ?? 0), FNV_PRIME),
	) >>> 0;

export const createRandom = (seed: number): TRandom => {
	let state = seed >>> 0;
	return (): number => {
		state = (state + MULBERRY_INCREMENT) >>> 0;
		let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
		mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
		return ((mixed ^ (mixed >>> 14)) >>> 0) / UINT32;
	};
};

export const pickFrom = <T>(random: TRandom, values: readonly T[]): T | undefined =>
	values[Math.floor(random() * A.length(values))];
