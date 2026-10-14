import { MS_PER_MINUTE, type TDurationModel, type TWaitBasis, WAIT_BASIS } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import { quantileOfSorted, sortAscending } from "./quantile.ts";

export const MIN_SAMPLES = 8;
export const MAX_SAMPLES = 120;
export const ROLLING_WINDOW_DAYS = 14;

const PRIOR_SHAPE: readonly number[] = [0.6, 0.75, 0.9, 1, 1, 1.1, 1.25, 1.5, 1.8, 2.2];

export type TDurationSamples = {
	values: readonly number[];
	basis: TWaitBasis;
};

export type TDurationSource = {
	doctor: readonly number[];
	clinic: readonly number[];
	slotMinutes: number;
};

const recent = (values: readonly number[]): readonly number[] => A.take(values, MAX_SAMPLES);

const priorFromSlot = (slotMinutes: number): readonly number[] =>
	A.map(PRIOR_SHAPE, (factor: number): number => Math.round(factor * slotMinutes * MS_PER_MINUTE));

export const selectSamples = (source: TDurationSource): TDurationSamples =>
	match(source)
		.when(
			(candidate: TDurationSource): boolean => A.length(candidate.doctor) >= MIN_SAMPLES,
			(): TDurationSamples => ({ values: recent(source.doctor), basis: WAIT_BASIS.DOCTOR }),
		)
		.when(
			(candidate: TDurationSource): boolean => A.length(candidate.clinic) >= MIN_SAMPLES,
			(): TDurationSamples => ({ values: recent(source.clinic), basis: WAIT_BASIS.CLINIC }),
		)
		.otherwise(
			(): TDurationSamples => ({ values: priorFromSlot(source.slotMinutes), basis: WAIT_BASIS.SCHEDULE }),
		);

const toMinutes = (milliseconds: number): number => Math.round((milliseconds / MS_PER_MINUTE) * 10) / 10;

export const summarize = (samples: TDurationSamples): TDurationModel => {
	const sorted = sortAscending(samples.values);
	return {
		p50Minutes: toMinutes(quantileOfSorted(sorted, 0.5)),
		p90Minutes: toMinutes(quantileOfSorted(sorted, 0.9)),
		sampleSize: samples.basis === WAIT_BASIS.SCHEDULE ? 0 : A.length(sorted),
		basis: samples.basis,
	};
};
