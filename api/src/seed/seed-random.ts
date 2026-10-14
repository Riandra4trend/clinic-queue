import { MS_PER_MINUTE } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import type { TRandom } from "../waiting/prng.ts";
import { FIRST_NAMES, LAST_NAMES, PHONE_PREFIX } from "./seed-data.ts";

const TWO_PI = 2 * Math.PI;
const PHONE_DIGITS = 4;
const PHONE_SPACE = 10_000;
const MIN_DURATION_MINUTES = 3;
const MAX_DURATION_FACTOR = 3.5;

export const between = (random: TRandom, low: number, high: number): number => low + (high - low) * random();

export const chance = (random: TRandom, probability: number): boolean => random() < probability;

export const pick = <T>(random: TRandom, values: readonly T[]): T =>
	values[Math.floor(random() * A.length(values))] as T;

export const standardNormal = (random: TRandom): number =>
	Math.sqrt(-2 * Math.log(Math.max(random(), Number.EPSILON))) * Math.cos(TWO_PI * random());

export const consultationMs = (random: TRandom, medianMinutes: number, spread: number): number => {
	const minutes = Math.exp(Math.log(medianMinutes) + spread * standardNormal(random));
	const bounded = Math.min(Math.max(minutes, MIN_DURATION_MINUTES), medianMinutes * MAX_DURATION_FACTOR);
	return Math.round(bounded * MS_PER_MINUTE);
};

export const syntheticName = (random: TRandom): string =>
	`${pick(random, FIRST_NAMES)} ${pick(random, LAST_NAMES)}`;

export const syntheticPhone = (random: TRandom): string =>
	`${PHONE_PREFIX}${String(Math.floor(random() * PHONE_SPACE)).padStart(PHONE_DIGITS, "0")}`;

export const roundToMinute = (epochMs: number): number => Math.round(epochMs / MS_PER_MINUTE) * MS_PER_MINUTE;
