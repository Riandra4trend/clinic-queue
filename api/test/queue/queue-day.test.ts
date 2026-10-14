import { PRIORITY_FLAG, QUEUE_EVENT, TICKET_STATUS } from "@clinic-queue/contracts";
import { A, D } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { QUEUE_COMMAND, type TQueueCommand } from "../../src/queue/queue-commands.ts";
import type { TQueueEvent, TTicket } from "../../src/queue/queue-types.ts";
import { replay } from "../../src/queue/reducer.ts";
import { createHarness, expectOk, roomPlan, slotAt } from "../helpers/queue-harness.ts";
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

const A_DAY: readonly TQueueCommand[] = [
	openRoom(),
	{ type: QUEUE_COMMAND.BOOK_SLOT, roomId: ROOM_ONE, slotAt: slotAt("08:00", 6) },
	{ type: QUEUE_COMMAND.RELEASE_SLOT, roomId: ROOM_ONE, slotAt: slotAt("08:00", 6) },
	walkIn("w1"),
	walkIn("w2"),
	walkIn("w3"),
	walkIn("w4"),
	flagElderly("Lansia 74 tahun", "w3"),
	callNext(),
	onTicket(QUEUE_COMMAND.RECALL),
	onTicket(QUEUE_COMMAND.SKIP),
	callNext(),
	onTicket(QUEUE_COMMAND.START, "w3"),
	onTicket(QUEUE_COMMAND.COMPLETE, "w3"),
	callNext(),
	onTicket(QUEUE_COMMAND.NO_SHOW, "w2"),
	cancel("Pulang lebih awal", "w4"),
	callNext(),
	transfer(ROOM_TWO, "Perlu tindakan"),
	openRoom(ROOM_TWO),
	{ type: QUEUE_COMMAND.COMPLETE_AND_CALL_NEXT, roomId: ROOM_TWO },
	{ type: QUEUE_COMMAND.COMPLETE_AND_CALL_NEXT, roomId: ROOM_TWO },
	closeRoom(),
	{ type: QUEUE_COMMAND.CLOSE_DAY },
];

const byName = (left: string, right: string): number => left.localeCompare(right);

describe("a normal queue day", (): void => {
	it("accepts every queue action on its normal path and records all 16 event types", (): void => {
		const harness = createHarness([roomPlan(ROOM_ONE, "A", []), roomPlan(ROOM_TWO, "B", [])]);
		expectOk(runInOrder(harness, A_DAY));
		const statuses = D.map(
			D.selectKeys(harness.state().tickets, ["w1", "w2", "w3", "w4"]),
			(ticket: TTicket): string => ticket.status,
		);
		expect(statuses).toEqual({
			w1: TICKET_STATUS.DONE,
			w2: TICKET_STATUS.NO_SHOW,
			w3: TICKET_STATUS.DONE,
			w4: TICKET_STATUS.CANCELLED,
		});
		const types = A.uniq(A.map(harness.events(), (event: TQueueEvent): string => event.type));
		expect(A.sort(types, byName)).toEqual(A.sort(D.values(QUEUE_EVENT), byName));
		expect(replay(harness.events())).toEqual(harness.state());
	});

	it("serves the flagged patient before earlier walk-ins and the skipped one last", (): void => {
		const harness = createHarness([roomPlan(ROOM_ONE, "A", []), roomPlan(ROOM_TWO, "B", [])]);
		const called = A.filterMap(A_DAY, (command: TQueueCommand): string | undefined => {
			const decision = expectOk(runInOrder(harness, [command]));
			const call = A.find(
				decision,
				(event: TQueueEvent): boolean => event.type === QUEUE_EVENT.TICKET_CALLED,
			);
			return call?.type === QUEUE_EVENT.TICKET_CALLED ? call.payload.ticketId : undefined;
		});
		expect(called).toEqual(["w1", "w3", "w2", "w1", "w1"]);
		expect(harness.state().tickets.w3?.flags[0]?.flag).toBe(PRIORITY_FLAG.ELDERLY);
	});
});
