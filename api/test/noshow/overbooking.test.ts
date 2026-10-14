import { SLOT_TYPE } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { binomialPmf, cumulativeAtMost } from "../../src/noshow/binomial.ts";
import { pooledRate, shrinkRate, slotTypeRates } from "../../src/noshow/no-show-rates.ts";
import { adviseOverbooking, extraCap } from "../../src/noshow/overbooking.ts";

const sum = (values: readonly number[]): number =>
	A.reduce(values, 0, (total: number, value: number): number => total + value);

describe("binomial distribution", (): void => {
	it("matches the textbook values and sums to one", (): void => {
		const pmf = binomialPmf(3, 0.5);
		expect(pmf[0]).toBeCloseTo(0.125, 12);
		expect(pmf[1]).toBeCloseTo(0.375, 12);
		expect(sum(binomialPmf(40, 0.83))).toBeCloseTo(1, 10);
		expect(cumulativeAtMost(binomialPmf(16, 0.85), 15)).toBeCloseTo(1 - 0.85 ** 16, 10);
	});

	it("handles certain shows and certain no-shows", (): void => {
		expect(binomialPmf(4, 1)).toEqual([0, 0, 0, 0, 1]);
		expect(binomialPmf(4, 0)).toEqual([1, 0, 0, 0, 0]);
	});
});

describe("no-show rates", (): void => {
	it("shrinks a thin slot type toward the clinic rate", (): void => {
		expect(shrinkRate(0, 0, 0.12)).toBeCloseTo(0.12, 10);
		expect(shrinkRate(3, 5, 0.1)).toBeCloseTo((3 + 2) / 25, 10);
		expect(shrinkRate(150, 1000, 0.1)).toBeCloseTo(152 / 1020, 10);
	});

	it("reports raw and shrunk rates per slot type", (): void => {
		const counts = [
			{ slotType: SLOT_TYPE.GENERAL, booked: 200, noShows: 20 },
			{ slotType: SLOT_TYPE.FOLLOW_UP, booked: 10, noShows: 5 },
		];
		expect(pooledRate(counts)).toBeCloseTo(25 / 210, 10);
		const followUp = slotTypeRates(counts)[1];
		expect(followUp?.rawRate).toBe(0.5);
		expect(followUp?.shrunkRate).toBeLessThan(0.5);
		expect(followUp?.shrunkRate).toBeGreaterThan(25 / 210);
	});
});

describe("overbooking advice", (): void => {
	it("recommends nothing when patients always come", (): void => {
		expect(adviseOverbooking(16, 0)).toMatchObject({ recommendedExtra: 0, overflowProbability: 0 });
	});

	it("recommends a modest number of extra bookings as no-shows rise", (): void => {
		expect(adviseOverbooking(16, 0.05).recommendedExtra).toBe(0);
		expect(adviseOverbooking(16, 0.1).recommendedExtra).toBe(1);
		expect(adviseOverbooking(16, 0.15).recommendedExtra).toBe(2);
		expect(adviseOverbooking(16, 0.4).recommendedExtra).toBe(2);
	});

	it("caps extra bookings at 15 percent of a small session", (): void => {
		expect(extraCap(6)).toBe(0);
		expect(adviseOverbooking(6, 0.3).recommendedExtra).toBe(0);
		expect(extraCap(10)).toBe(1);
	});

	it("reports the overflow risk it accepts", (): void => {
		const advice = adviseOverbooking(16, 0.15);
		expect(advice.overflowProbability).toBeGreaterThan(0);
		expect(advice.overflowProbability).toBeLessThan(0.5);
		expect(advice.expectedShows).toBeCloseTo(18 * 0.85, 8);
	});

	it("never recommends fewer extra bookings when the no-show rate is higher", (): void => {
		fc.assert(
			fc.property(
				fc.integer({ min: 1, max: 40 }),
				fc.double({ min: 0, max: 0.6, noNaN: true }),
				fc.double({ min: 0, max: 0.6, noNaN: true }),
				(capacity: number, first: number, second: number): void => {
					const low = Math.min(first, second);
					const high = Math.max(first, second);
					expect(adviseOverbooking(capacity, high).recommendedExtra).toBeGreaterThanOrEqual(
						adviseOverbooking(capacity, low).recommendedExtra,
					);
				},
			),
			{ numRuns: 300 },
		);
	});
});
