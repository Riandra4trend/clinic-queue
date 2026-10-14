import { ERROR_CODE, type TErrorCode } from "@clinic-queue/contracts";
import { describe, expect, it } from "vitest";
import { decide } from "../../src/queue/decide.ts";
import { QUEUE_COMMAND, type TQueueCommand } from "../../src/queue/queue-commands.ts";
import { emptyQueueState } from "../../src/queue/reducer.ts";
import { at, createHarness, roomPlan, STAFF, slotAt } from "../helpers/queue-harness.ts";
import {
	callNext,
	cancel,
	closeRoom,
	flagElderly,
	onTicket,
	openRoom,
	ROOM_ONE,
	ROOM_TWO,
	runInOrder,
	transfer,
	walkIn,
} from "../helpers/queue-script.ts";

type TRefusal = readonly [name: string, code: TErrorCode, commands: readonly TQueueCommand[]];

const W1 = walkIn("w1");
const CALLED = [openRoom(), W1, callNext()] as const;
const INSIDE = [...CALLED, onTicket(QUEUE_COMMAND.START)] as const;
const MISSING = "room_missing";

const REFUSALS: readonly TRefusal[] = [
	[
		"any command after the day closed",
		ERROR_CODE.DAY_CLOSED,
		[{ type: QUEUE_COMMAND.CLOSE_DAY }, callNext()],
	],
	["opening an unknown room", ERROR_CODE.ROOM_NOT_FOUND, [openRoom(MISSING)]],
	["a transfer to an unknown room", ERROR_CODE.ROOM_NOT_FOUND, [W1, transfer(MISSING)]],
	["checking the same ticket in twice", ERROR_CODE.ALREADY_CHECKED_IN, [W1, W1]],
	["calling in a room that is not open", ERROR_CODE.ROOM_NOT_OPEN, [W1, callNext()]],
	["closing a room that is not open", ERROR_CODE.ROOM_NOT_OPEN, [closeRoom()]],
	["calling while a patient is called", ERROR_CODE.ROOM_BUSY, [...CALLED, walkIn("w2"), callNext()]],
	["closing a room with a patient inside", ERROR_CODE.ROOM_BUSY, [...CALLED, closeRoom()]],
	["calling with nobody waiting", ERROR_CODE.QUEUE_EMPTY, [openRoom(), callNext()]],
	["opening a room twice", ERROR_CODE.ROOM_ALREADY_OPEN, [openRoom(), openRoom()]],
	[
		"booking a slot a walk-in already took",
		ERROR_CODE.SLOT_UNAVAILABLE,
		[W1, { type: QUEUE_COMMAND.BOOK_SLOT, roomId: ROOM_ONE, slotAt: slotAt("08:00", 0) }],
	],
	["an unknown ticket", ERROR_CODE.TICKET_NOT_FOUND, [onTicket(QUEUE_COMMAND.RECALL, "ghost")]],
	["a finished ticket", ERROR_CODE.TICKET_FINISHED, [W1, cancel(), onTicket(QUEUE_COMMAND.RECALL)]],
	["a recall before the call", ERROR_CODE.TICKET_NOT_CALLED, [W1, onTicket(QUEUE_COMMAND.RECALL)]],
	["a skip before the call", ERROR_CODE.TICKET_NOT_CALLED, [W1, onTicket(QUEUE_COMMAND.SKIP)]],
	["starting before the call", ERROR_CODE.TICKET_NOT_CALLED, [W1, onTicket(QUEUE_COMMAND.START)]],
	[
		"a no-show for a patient inside",
		ERROR_CODE.TICKET_NOT_CALLED,
		[...INSIDE, onTicket(QUEUE_COMMAND.NO_SHOW)],
	],
	["completing a waiting ticket", ERROR_CODE.TICKET_NOT_ACTIVE, [W1, onTicket(QUEUE_COMMAND.COMPLETE)]],
	["a flag for a called patient", ERROR_CODE.TICKET_NOT_WAITING, [...CALLED, flagElderly()]],
	["cancelling a patient inside", ERROR_CODE.TICKET_NOT_WAITING, [...INSIDE, cancel()]],
	[
		"a third recall",
		ERROR_CODE.RECALL_LIMIT_REACHED,
		[
			...CALLED,
			onTicket(QUEUE_COMMAND.RECALL),
			onTicket(QUEUE_COMMAND.RECALL),
			onTicket(QUEUE_COMMAND.RECALL),
		],
	],
	[
		"a third skip",
		ERROR_CODE.SKIP_LIMIT_REACHED,
		[
			...CALLED,
			onTicket(QUEUE_COMMAND.SKIP),
			callNext(),
			onTicket(QUEUE_COMMAND.SKIP),
			callNext(),
			onTicket(QUEUE_COMMAND.SKIP),
		],
	],
	["a cancellation without a reason", ERROR_CODE.VALIDATION_ERROR, [W1, cancel("ok")]],
	["a transfer without a reason", ERROR_CODE.VALIDATION_ERROR, [W1, transfer(ROOM_TWO, " ")]],
	["a flag without a reason", ERROR_CODE.VALIDATION_ERROR, [W1, flagElderly("x")]],
	["a transfer to the same room", ERROR_CODE.SAME_ROOM, [W1, transfer(ROOM_ONE)]],
	["the same flag twice", ERROR_CODE.ALREADY_FLAGGED, [W1, flagElderly(), flagElderly()]],
];

describe("queue refusals", (): void => {
	it("refuses any command before the day is opened", (): void => {
		expect(decide(emptyQueueState(), callNext(), { at: at("08:00"), actor: STAFF })).toEqual({
			ok: false,
			code: ERROR_CODE.DAY_NOT_OPEN,
		});
	});

	it.each(REFUSALS)(
		"refuses %s with %s",
		(_name: string, code: TErrorCode, commands: readonly TQueueCommand[]): void => {
			const harness = createHarness([roomPlan(ROOM_ONE, "A", []), roomPlan(ROOM_TWO, "B", [])]);
			expect(runInOrder(harness, commands)).toEqual({ ok: false, code });
		},
	);
});
