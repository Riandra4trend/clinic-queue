import { cpus } from "node:os";
import { performance } from "node:perf_hooks";
import { MS_PER_MINUTE } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import { createLogger, LOG_LEVEL } from "../platform/logger.ts";
import { LOG_EVENT } from "../shared/log-events.ts";
import { createRandom } from "../waiting/prng.ts";
import { quantile } from "../waiting/quantile.ts";
import { SIMULATION_RUNS, simulateWaits, type TWaitSimulationInput } from "../waiting/wait-estimator.ts";

const LINE_LENGTHS: readonly number[] = [5, 10, 20];
const SAMPLE_COUNT = 120;
const WARM_UP = 5;
const REPETITIONS = 20;
const SHORTEST_MINUTES = 6;
const SPREAD_MINUTES = 14;
const ELAPSED_MINUTES = 6;
const SAMPLE_SEED = 20_261_014;
const MEDIAN = 0.5;
const HUNDREDTHS = 100;
const BENCH_ENVIRONMENT = "bench";

const random = createRandom(SAMPLE_SEED);
const samples = A.makeWithIndex(
	SAMPLE_COUNT,
	(): number => (SHORTEST_MINUTES + random() * SPREAD_MINUTES) * MS_PER_MINUTE,
);

const inputFor = (positions: number, repetition: number): TWaitSimulationInput => ({
	samples,
	positions,
	activeElapsedMs: ELAPSED_MINUTES * MS_PER_MINUTE,
	runs: SIMULATION_RUNS,
	seed: repetition + 1,
});

const timeOnce = (input: TWaitSimulationInput): number => {
	const started = performance.now();
	simulateWaits(input);
	return performance.now() - started;
};

const timings = (positions: number, count: number): readonly number[] =>
	A.makeWithIndex(count, (repetition: number): number => timeOnce(inputFor(positions, repetition)));

const hundredths = (milliseconds: number): number => Math.round(milliseconds * HUNDREDTHS) / HUNDREDTHS;

const logger = createLogger({ environment: BENCH_ENVIRONMENT, minLevel: LOG_LEVEL.INFO });

A.forEach(LINE_LENGTHS, (positions: number): void => {
	timings(positions, WARM_UP);
	const measured = timings(positions, REPETITIONS);
	logger.info(LOG_EVENT.BENCH_WAIT_SIMULATION, {
		patients_ahead: positions,
		runs: SIMULATION_RUNS,
		samples: SAMPLE_COUNT,
		repetitions: REPETITIONS,
		median_ms: hundredths(quantile(measured, MEDIAN)),
		worst_ms: hundredths(
			A.reduce(measured, 0, (worst: number, value: number): number => Math.max(worst, value)),
		),
		node: process.version,
		cpu: cpus()[0]?.model.trim() ?? null,
	});
});
