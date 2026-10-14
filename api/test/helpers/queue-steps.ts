import { PRIORITY_FLAG, type TPriorityFlag } from "@clinic-queue/contracts";
import fc from "fast-check";
import { QUEUE_COMMAND } from "../../src/queue/queue-commands.ts";
import type { TRoomPlan } from "../../src/queue/queue-types.ts";
import { roomPlan } from "./queue-harness.ts";

export const PROPERTY_ROOMS: readonly TRoomPlan[] = [
	roomPlan("room_one", "A", [0, 2, 3], "09:30"),
	roomPlan("room_two", "B", [1, 4], "09:30"),
];

export const PROPERTY_GRID_SLOTS = 6;

export const TICKET_ACTIONS = [
	QUEUE_COMMAND.RECALL,
	QUEUE_COMMAND.SKIP,
	QUEUE_COMMAND.START,
	QUEUE_COMMAND.COMPLETE,
	QUEUE_COMMAND.NO_SHOW,
] as const;
export type TTicketAction = (typeof TICKET_ACTIONS)[number];

export const STEP = {
	ADVANCE: "advance",
	WALK_IN: "walk_in",
	APPOINTMENT: "appointment",
	BOOK: "book",
	RELEASE: "release",
	OPEN: "open",
	CLOSE_ROOM: "close_room",
	CALL_NEXT: "call_next",
	COMPLETE_AND_CALL_NEXT: "complete_and_call_next",
	TICKET: "ticket",
	CANCEL: "cancel",
	TRANSFER: "transfer",
	FLAG: "flag",
} as const;

export type TStep =
	| { kind: typeof STEP.ADVANCE; minutes: number }
	| { kind: typeof STEP.WALK_IN; room: number }
	| { kind: typeof STEP.APPOINTMENT | typeof STEP.BOOK | typeof STEP.RELEASE; room: number; slot: number }
	| { kind: typeof STEP.OPEN | typeof STEP.CLOSE_ROOM; room: number }
	| { kind: typeof STEP.CALL_NEXT | typeof STEP.COMPLETE_AND_CALL_NEXT; room: number }
	| { kind: typeof STEP.TICKET; action: TTicketAction; pick: number; active: boolean }
	| { kind: typeof STEP.CANCEL; pick: number }
	| { kind: typeof STEP.TRANSFER; pick: number; room: number }
	| { kind: typeof STEP.FLAG; pick: number; flag: TPriorityFlag };

const room = fc.integer({ min: 0, max: 1 });
const pick = fc.nat({ max: 40 });
const slot = fc.nat({ max: PROPERTY_GRID_SLOTS - 1 });
const flags: readonly TPriorityFlag[] = [
	PRIORITY_FLAG.ELDERLY,
	PRIORITY_FLAG.PREGNANT,
	PRIORITY_FLAG.DISABILITY,
	PRIORITY_FLAG.URGENT,
];

export const stepArbitrary: fc.Arbitrary<TStep> = fc.oneof(
	{
		weight: 4,
		arbitrary: fc.record({ kind: fc.constant(STEP.ADVANCE), minutes: fc.integer({ min: 0, max: 30 }) }),
	},
	{ weight: 5, arbitrary: fc.record({ kind: fc.constant(STEP.WALK_IN), room }) },
	{ weight: 3, arbitrary: fc.record({ kind: fc.constant(STEP.APPOINTMENT), room, slot }) },
	{ weight: 1, arbitrary: fc.record({ kind: fc.constant(STEP.BOOK), room, slot }) },
	{ weight: 1, arbitrary: fc.record({ kind: fc.constant(STEP.RELEASE), room, slot }) },
	{ weight: 2, arbitrary: fc.record({ kind: fc.constant(STEP.OPEN), room }) },
	{ weight: 1, arbitrary: fc.record({ kind: fc.constant(STEP.CLOSE_ROOM), room }) },
	{ weight: 4, arbitrary: fc.record({ kind: fc.constant(STEP.CALL_NEXT), room }) },
	{ weight: 3, arbitrary: fc.record({ kind: fc.constant(STEP.COMPLETE_AND_CALL_NEXT), room }) },
	{
		weight: 9,
		arbitrary: fc.record({
			kind: fc.constant(STEP.TICKET),
			action: fc.constantFrom(...TICKET_ACTIONS),
			pick,
			active: fc.boolean(),
		}),
	},
	{ weight: 1, arbitrary: fc.record({ kind: fc.constant(STEP.CANCEL), pick }) },
	{ weight: 2, arbitrary: fc.record({ kind: fc.constant(STEP.TRANSFER), pick, room }) },
	{
		weight: 2,
		arbitrary: fc.record({ kind: fc.constant(STEP.FLAG), pick, flag: fc.constantFrom(...flags) }),
	},
);

export const isAdvance = (step: TStep): step is Extract<TStep, { kind: typeof STEP.ADVANCE }> =>
	step.kind === STEP.ADVANCE;
