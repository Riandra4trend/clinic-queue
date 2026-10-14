import { A } from "@mobily/ts-belt";
import { match } from "ts-pattern";

const pointMass = (trials: number, at: number): readonly number[] =>
	A.makeWithIndex(trials + 1, (count: number): number => (count === at ? 1 : 0));

const interiorPmf = (trials: number, probability: number): readonly number[] => {
	const odds = probability / (1 - probability);
	let current = (1 - probability) ** trials;
	return A.makeWithIndex(trials + 1, (count: number): number => {
		current = count === 0 ? current : (current * (trials - count + 1) * odds) / count;
		return current;
	});
};

export const binomialPmf = (trials: number, probability: number): readonly number[] =>
	match(probability)
		.when(
			(value: number): boolean => value <= 0,
			(): readonly number[] => pointMass(trials, 0),
		)
		.when(
			(value: number): boolean => value >= 1,
			(): readonly number[] => pointMass(trials, trials),
		)
		.otherwise((): readonly number[] => interiorPmf(trials, probability));

export const cumulativeAtMost = (pmf: readonly number[], limit: number): number =>
	A.reduceWithIndex(pmf, 0, (total: number, mass: number, count: number): number =>
		count <= limit ? total + mass : total,
	);

export const expectedExcess = (pmf: readonly number[], capacity: number): number =>
	A.reduceWithIndex(
		pmf,
		0,
		(total: number, mass: number, count: number): number => total + mass * Math.max(0, count - capacity),
	);

export const expectedValue = (pmf: readonly number[]): number =>
	A.reduceWithIndex(pmf, 0, (total: number, mass: number, count: number): number => total + mass * count);
