import { MS_PER_MINUTE, type TWaitRange } from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";
import { createRandom, pickFrom, type TRandom } from "./prng.ts";
import { quantileOfSorted, sortAscending } from "./quantile.ts";

export const SIMULATION_RUNS = 1000;
export const LOW_QUANTILE = 0.5;
export const HIGH_QUANTILE = 0.9;
export const ROUNDING_MINUTES = 5;
const RESIDUAL_FLOOR_MS = 2 * MS_PER_MINUTE;

export type TWaitSimulationInput = {
	samples: readonly number[];
	positions: number;
	activeElapsedMs: number | null;
	runs: number;
	seed: number;
};

export type TWaitQuantiles = {
	p50Ms: number;
	p90Ms: number;
};

const residualSampler = (
	samples: readonly number[],
	elapsedMs: number | null,
): ((random: TRandom) => number) => {
	if (G.isNullable(elapsedMs)) {
		return (): number => 0;
	}
	const longer = A.filterMap(samples, (sample: number): number | undefined =>
		sample > elapsedMs ? sample - elapsedMs : undefined,
	);
	return A.isEmpty(longer)
		? (): number => RESIDUAL_FLOOR_MS
		: (random: TRandom): number => pickFrom(random, longer) ?? RESIDUAL_FLOOR_MS;
};

const simulateRun = (
	random: TRandom,
	samples: readonly number[],
	positions: number,
	residual: (random: TRandom) => number,
): readonly number[] => {
	let total = residual(random);
	return A.makeWithIndex(positions, (position: number): number => {
		total += position === 0 ? 0 : (pickFrom(random, samples) ?? 0);
		return total;
	});
};

export const simulateWaits = (input: TWaitSimulationInput): readonly TWaitQuantiles[] => {
	if (input.positions <= 0 || A.isEmpty(input.samples)) {
		return [];
	}
	const random = createRandom(input.seed);
	const residual = residualSampler(input.samples, input.activeElapsedMs);
	const runs = A.makeWithIndex(input.runs, (): readonly number[] =>
		simulateRun(random, input.samples, input.positions, residual),
	);
	return A.makeWithIndex(input.positions, (position: number): TWaitQuantiles => {
		const sorted = sortAscending(A.map(runs, (run: readonly number[]): number => run[position] ?? 0));
		return { p50Ms: quantileOfSorted(sorted, LOW_QUANTILE), p90Ms: quantileOfSorted(sorted, HIGH_QUANTILE) };
	});
};

export const toWaitRange = (
	quantiles: TWaitQuantiles,
	basis: TWaitRange["basis"],
	sampleSize: number,
): TWaitRange => {
	const step = ROUNDING_MINUTES * MS_PER_MINUTE;
	const low = Math.floor(quantiles.p50Ms / step) * ROUNDING_MINUTES;
	const high = Math.max(Math.ceil(quantiles.p90Ms / step) * ROUNDING_MINUTES, low + ROUNDING_MINUTES);
	return { lowMinutes: low, highMinutes: high, basis, sampleSize };
};
