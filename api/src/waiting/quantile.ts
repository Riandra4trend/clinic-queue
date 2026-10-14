import { A } from "@mobily/ts-belt";

export const sortAscending = (values: readonly number[]): readonly number[] =>
	A.sort(values, (left: number, right: number): number => left - right);

export const quantileOfSorted = (sorted: readonly number[], probability: number): number => {
	const count = A.length(sorted);
	if (count === 0) {
		return 0;
	}
	const position = (count - 1) * Math.min(1, Math.max(0, probability));
	const lowerIndex = Math.floor(position);
	const lower = sorted[lowerIndex] ?? 0;
	const upper = sorted[Math.min(count - 1, lowerIndex + 1)] ?? lower;
	return lower + (upper - lower) * (position - lowerIndex);
};

export const quantile = (values: readonly number[], probability: number): number =>
	quantileOfSorted(sortAscending(values), probability);
