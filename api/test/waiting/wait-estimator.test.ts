import { MS_PER_MINUTE, WAIT_BASIS } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { selectSamples, summarize } from "../../src/waiting/duration-model.ts";
import { quantile } from "../../src/waiting/quantile.ts";
import { simulateWaits, type TWaitQuantiles, toWaitRange } from "../../src/waiting/wait-estimator.ts";

const minutes = (value: number): number => value * MS_PER_MINUTE;
const RUNS = 1000;

describe("quantiles", (): void => {
	it("interpolates linearly between order statistics", (): void => {
		expect(quantile([1, 2, 3, 4, 5], 0.5)).toBe(3);
		expect(quantile([5, 1, 4, 2, 3], 0.9)).toBeCloseTo(4.6, 10);
		expect(quantile([7], 0.9)).toBe(7);
		expect(quantile([], 0.5)).toBe(0);
	});
});

describe("wait simulation", (): void => {
	it("adds whole consultations for each patient ahead when durations never vary", (): void => {
		const waits = simulateWaits({
			samples: [minutes(10)],
			positions: 4,
			activeElapsedMs: null,
			runs: RUNS,
			seed: 7,
		});
		expect(A.map(waits, (wait: TWaitQuantiles): number => wait.p90Ms)).toEqual([
			0,
			minutes(10),
			minutes(20),
			minutes(30),
		]);
	});

	it("draws the current consultation's remainder only from longer past consultations", (): void => {
		const [head] = simulateWaits({
			samples: [minutes(10), minutes(15), minutes(20)],
			positions: 1,
			activeElapsedMs: minutes(12),
			runs: RUNS,
			seed: 11,
		});
		expect(head?.p50Ms).toBeGreaterThanOrEqual(minutes(3));
		expect(head?.p90Ms).toBeLessThanOrEqual(minutes(8));
	});

	it("does not add percentiles: the 90th percentile of a sum is below the sum of 90th percentiles", (): void => {
		const samples = [minutes(5), minutes(10), minutes(15)];
		const waits = simulateWaits({ samples, positions: 10, activeElapsedMs: null, runs: RUNS, seed: 3 });
		const tenth = waits[9] as TWaitQuantiles;
		const naiveSum = 9 * quantile(samples, 0.9);
		expect(tenth.p90Ms).toBeLessThan(naiveSum);
		expect(tenth.p50Ms).toBeGreaterThan(minutes(85));
		expect(tenth.p50Ms).toBeLessThan(minutes(95));
		expect(tenth.p90Ms).toBeGreaterThan(minutes(100));
		expect(tenth.p90Ms).toBeLessThan(minutes(112));
	});

	it("never shrinks further down the line and keeps P90 at or above P50", (): void => {
		fc.assert(
			fc.property(
				fc.array(fc.integer({ min: 1, max: 60 }), { minLength: 1, maxLength: 40 }),
				fc.integer({ min: 1, max: 25 }),
				fc.option(fc.integer({ min: 0, max: 60 }), { nil: null }),
				fc.nat(),
				(sampleMinutes: number[], positions: number, elapsed: number | null, seed: number): void => {
					const waits = simulateWaits({
						samples: A.map(sampleMinutes, minutes),
						positions,
						activeElapsedMs: elapsed === null ? null : minutes(elapsed),
						runs: 200,
						seed,
					});
					A.forEachWithIndex(waits, (index: number, wait: TWaitQuantiles): void => {
						expect(wait.p90Ms).toBeGreaterThanOrEqual(wait.p50Ms);
						const previous = waits[index - 1];
						if (previous !== undefined) {
							expect(wait.p50Ms).toBeGreaterThanOrEqual(previous.p50Ms);
						}
					});
				},
			),
			{ numRuns: 100 },
		);
	});

	it("gives the same answer for the same seed", (): void => {
		const input = {
			samples: [minutes(4), minutes(9), minutes(13), minutes(21)],
			positions: 6,
			activeElapsedMs: minutes(2),
			runs: RUNS,
			seed: 42,
		};
		expect(simulateWaits(input)).toEqual(simulateWaits(input));
	});
});

describe("wait ranges", (): void => {
	it("rounds outward to five minutes and never shows a zero-width range", (): void => {
		expect(toWaitRange({ p50Ms: minutes(12), p90Ms: minutes(23) }, WAIT_BASIS.DOCTOR, 40)).toEqual({
			lowMinutes: 10,
			highMinutes: 25,
			basis: WAIT_BASIS.DOCTOR,
			sampleSize: 40,
		});
		expect(toWaitRange({ p50Ms: minutes(10), p90Ms: minutes(10) }, WAIT_BASIS.DOCTOR, 40).highMinutes).toBe(
			15,
		);
		expect(toWaitRange({ p50Ms: 0, p90Ms: 0 }, WAIT_BASIS.DOCTOR, 40)).toMatchObject({
			lowMinutes: 0,
			highMinutes: 5,
		});
	});
});

describe("duration samples", (): void => {
	it("falls back from the doctor to the clinic to the schedule when history is thin", (): void => {
		const few = [minutes(10), minutes(12)];
		const many = A.makeWithIndex(10, (index: number): number => minutes(8 + index));
		expect(selectSamples({ doctor: many, clinic: [], slotMinutes: 15 }).basis).toBe(WAIT_BASIS.DOCTOR);
		expect(selectSamples({ doctor: few, clinic: many, slotMinutes: 15 }).basis).toBe(WAIT_BASIS.CLINIC);
		const prior = selectSamples({ doctor: few, clinic: few, slotMinutes: 15 });
		expect(prior.basis).toBe(WAIT_BASIS.SCHEDULE);
		expect(summarize(prior)).toMatchObject({ p50Minutes: 15.8, sampleSize: 0, basis: WAIT_BASIS.SCHEDULE });
	});
});
