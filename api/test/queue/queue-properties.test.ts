import { MS_PER_MINUTE } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { QUEUE_COMMAND } from "../../src/queue/queue-commands.ts";
import type { TRoomPlan } from "../../src/queue/queue-types.ts";
import { replay, replayUntil } from "../../src/queue/reducer.ts";
import {
	isAdvance,
	PROPERTY_ROOMS,
	stepArbitrary,
	type TStep,
	toCommand,
} from "../helpers/queue-arbitraries.ts";
import { at, createHarness, type THarness } from "../helpers/queue-harness.ts";
import {
	expectBookingsKeepPriority,
	expectCallsTakeTheHead,
	expectExactlyOneEnding,
	expectFirstComeFirstServed,
	expectFlagAndSkipRules,
	expectStructure,
	expectTerminalUnchanged,
} from "../helpers/queue-invariants.ts";

const RUNS = 300;
const MAX_STEPS = 90;
const CLOSING_GAP_MINUTES = 60;

type TRun = {
	harness: THarness;
	clock: number;
};

const openedHarness = (): THarness => {
	const harness = createHarness(PROPERTY_ROOMS);
	A.forEach(PROPERTY_ROOMS, (plan: TRoomPlan): void => {
		harness.run({ type: QUEUE_COMMAND.OPEN_ROOM, roomId: plan.roomId, doctorId: plan.doctorId }, at("07:30"));
	});
	return harness;
};

const play = (steps: readonly TStep[]): TRun =>
	A.reduceWithIndex(
		steps,
		{ harness: openedHarness(), clock: at("07:30") },
		(run: TRun, step: TStep, index: number): TRun => {
			if (isAdvance(step)) {
				return { ...run, clock: run.clock + step.minutes * MS_PER_MINUTE };
			}
			const before = run.harness.state();
			const command = toCommand(step, before, index);
			if (command === null) {
				return run;
			}
			const decision = run.harness.run(command, run.clock);
			const after = run.harness.state();
			expectStructure(after);
			expectTerminalUnchanged(before, after);
			expectFirstComeFirstServed(after);
			expectBookingsKeepPriority(after);
			if (decision.ok) {
				expectCallsTakeTheHead(before, decision.events);
				expectFlagAndSkipRules(before, after, decision.events);
			}
			return run;
		},
	);

const steps = fc.array(stepArbitrary, { minLength: 1, maxLength: MAX_STEPS, size: "max" });

describe("queue reducer properties", (): void => {
	it("keeps every ticket in one place and every policy rule after each command", (): void => {
		fc.assert(
			fc.property(steps, (generated: readonly TStep[]): void => {
				play(generated);
			}),
			{ numRuns: RUNS },
		);
	});

	it("ends every ticket in exactly one terminal state once the day closes", (): void => {
		fc.assert(
			fc.property(steps, (generated: readonly TStep[]): void => {
				const run = play(generated);
				const closing = run.harness.run(
					{ type: QUEUE_COMMAND.CLOSE_DAY },
					run.clock + CLOSING_GAP_MINUTES * MS_PER_MINUTE,
				);
				expect(closing.ok).toBe(true);
				expectExactlyOneEnding(run.harness.state(), run.harness.events());
			}),
			{ numRuns: RUNS },
		);
	});

	it("rebuilds the live state from the log, and any earlier live state from a prefix", (): void => {
		fc.assert(
			fc.property(steps, fc.nat(), (generated: readonly TStep[], cut: number): void => {
				const run = play(generated);
				const log = run.harness.events();
				expect(replay(log)).toEqual(run.harness.state());
				const history = run.harness.history();
				const earlier = A.get(history, cut % A.length(history));
				expect(replayUntil(log, earlier?.seq ?? 0)).toEqual(earlier);
				const prefix = A.take(log, (cut % A.length(log)) + 1);
				expect(replayUntil(log, A.last(prefix)?.seq ?? 0)).toEqual(replay(prefix));
			}),
			{ numRuns: RUNS },
		);
	});
});
