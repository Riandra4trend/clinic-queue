import { ERROR_CODE, QUEUE_EVENT, TICKET_KIND, TICKET_STATUS } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { waitingInRoom } from "../../src/queue/ordering.ts";
import { QUEUE_COMMAND } from "../../src/queue/queue-commands.ts";
import type { TQueueEvent, TTicket } from "../../src/queue/queue-types.ts";
import { replay, replayUntil } from "../../src/queue/reducer.ts";
import { at, createHarness, expectOk, roomPlan, type THarness } from "../helpers/queue-harness.ts";

const ONE = "room_one";
const TWO = "room_two";

const walkIn = (harness: THarness, ticketId: string, time: number, roomId: string = ONE): void => {
	expectOk(
		harness.run(
			{
				type: QUEUE_COMMAND.CHECK_IN,
				ticketId,
				roomId,
				kind: TICKET_KIND.WALK_IN,
				appointmentId: null,
				scheduledAt: null,
				patientRef: `patient_${ticketId}`,
				initials: "B. S.",
			},
			time,
		),
	);
};

const order = (harness: THarness, roomId: string = ONE): readonly string[] =>
	A.map(waitingInRoom(harness.state(), roomId), (ticket: TTicket): string => ticket.ticketId);

const openedHarness = (): THarness => {
	const harness = createHarness([roomPlan(ONE, "A", []), roomPlan(TWO, "B", [])]);
	expectOk(harness.run({ type: QUEUE_COMMAND.OPEN_ROOM, roomId: ONE, doctorId: "doc_one" }, at("07:55")));
	return harness;
};

describe("queue actions", (): void => {
	it("refuses to call while the doctor has not opened the room", (): void => {
		const harness = createHarness([roomPlan(ONE, "A", [])]);
		walkIn(harness, "walk_1", at("08:00"));
		expect(harness.run({ type: QUEUE_COMMAND.CALL_NEXT, roomId: ONE }, at("08:01"))).toEqual({
			ok: false,
			code: ERROR_CODE.ROOM_NOT_OPEN,
		});
	});

	it("calls the head of the line and keeps one patient per room", (): void => {
		const harness = openedHarness();
		walkIn(harness, "walk_1", at("08:00"));
		walkIn(harness, "walk_2", at("08:01"));
		expectOk(harness.run({ type: QUEUE_COMMAND.CALL_NEXT, roomId: ONE }, at("08:02")));
		expect(harness.state().tickets.walk_1?.status).toBe(TICKET_STATUS.CALLED);
		expect(harness.run({ type: QUEUE_COMMAND.CALL_NEXT, roomId: ONE }, at("08:03"))).toEqual({
			ok: false,
			code: ERROR_CODE.ROOM_BUSY,
		});
	});

	it("puts a skipped patient back the configured number of places", (): void => {
		const harness = openedHarness();
		A.forEach(["w1", "w2", "w3", "w4", "w5"], (id: string): void => walkIn(harness, id, at("08:00")));
		expectOk(harness.run({ type: QUEUE_COMMAND.CALL_NEXT, roomId: ONE }, at("08:05")));
		expectOk(harness.run({ type: QUEUE_COMMAND.SKIP, ticketId: "w1" }, at("08:07")));
		expect(order(harness)).toEqual(["w2", "w3", "w4", "w1", "w5"]);
		expect(harness.state().tickets.w1?.skips).toBe(1);
	});

	it("stops skipping at the limit so staff record a no-show instead", (): void => {
		const harness = openedHarness();
		walkIn(harness, "w1", at("08:00"));
		A.forEach([1, 2], (): void => {
			expectOk(harness.run({ type: QUEUE_COMMAND.CALL_NEXT, roomId: ONE }, at("08:05")));
			expectOk(harness.run({ type: QUEUE_COMMAND.SKIP, ticketId: "w1" }, at("08:06")));
		});
		expectOk(harness.run({ type: QUEUE_COMMAND.CALL_NEXT, roomId: ONE }, at("08:07")));
		expect(harness.run({ type: QUEUE_COMMAND.SKIP, ticketId: "w1" }, at("08:08"))).toEqual({
			ok: false,
			code: ERROR_CODE.SKIP_LIMIT_REACHED,
		});
		expectOk(harness.run({ type: QUEUE_COMMAND.NO_SHOW, ticketId: "w1" }, at("08:09")));
		expect(harness.state().tickets.w1?.status).toBe(TICKET_STATUS.NO_SHOW);
		expect(harness.state().rooms[ONE]?.activeTicketId).toBeNull();
	});

	it("limits recalls and counts each one", (): void => {
		const harness = openedHarness();
		walkIn(harness, "w1", at("08:00"));
		expectOk(harness.run({ type: QUEUE_COMMAND.CALL_NEXT, roomId: ONE }, at("08:01")));
		expectOk(harness.run({ type: QUEUE_COMMAND.RECALL, ticketId: "w1" }, at("08:02")));
		expectOk(harness.run({ type: QUEUE_COMMAND.RECALL, ticketId: "w1" }, at("08:03")));
		expect(harness.run({ type: QUEUE_COMMAND.RECALL, ticketId: "w1" }, at("08:04"))).toEqual({
			ok: false,
			code: ERROR_CODE.RECALL_LIMIT_REACHED,
		});
		expect(A.length(harness.state().calls)).toBe(3);
	});

	it("transfers a patient to another room's line and frees the first room", (): void => {
		const harness = openedHarness();
		walkIn(harness, "w1", at("08:00"));
		walkIn(harness, "b1", at("08:20"), TWO);
		expectOk(harness.run({ type: QUEUE_COMMAND.CALL_NEXT, roomId: ONE }, at("08:21")));
		expectOk(harness.run({ type: QUEUE_COMMAND.START, ticketId: "w1" }, at("08:22")));
		expectOk(
			harness.run(
				{ type: QUEUE_COMMAND.TRANSFER, ticketId: "w1", toRoomId: TWO, reason: "Perlu tindakan" },
				at("08:30"),
			),
		);
		expect(harness.state().rooms[ONE]?.activeTicketId).toBeNull();
		expect(order(harness, TWO)).toEqual(["w1", "b1"]);
		expect(
			harness.run(
				{ type: QUEUE_COMMAND.TRANSFER, ticketId: "w1", toRoomId: TWO, reason: "Lagi" },
				at("08:31"),
			),
		).toEqual({ ok: false, code: ERROR_CODE.SAME_ROOM });
	});

	it("completes and calls the next patient in one step", (): void => {
		const harness = openedHarness();
		walkIn(harness, "w1", at("08:00"));
		walkIn(harness, "w2", at("08:01"));
		expectOk(harness.run({ type: QUEUE_COMMAND.CALL_NEXT, roomId: ONE }, at("08:02")));
		const events = expectOk(
			harness.run({ type: QUEUE_COMMAND.COMPLETE_AND_CALL_NEXT, roomId: ONE }, at("08:14")),
		);
		expect(A.map(events, (event: TQueueEvent): string => event.type)).toEqual([
			QUEUE_EVENT.TICKET_COMPLETED,
			QUEUE_EVENT.TICKET_CALLED,
		]);
		expect(harness.state().tickets.w2?.status).toBe(TICKET_STATUS.CALLED);
	});

	it("refuses every action on a finished ticket", (): void => {
		const harness = openedHarness();
		walkIn(harness, "w1", at("08:00"));
		expectOk(harness.run({ type: QUEUE_COMMAND.CANCEL, ticketId: "w1", reason: "Pulang" }, at("08:01")));
		expect(harness.run({ type: QUEUE_COMMAND.RECALL, ticketId: "w1" }, at("08:02"))).toEqual({
			ok: false,
			code: ERROR_CODE.TICKET_FINISHED,
		});
	});

	it("marks every unfinished ticket unserved when the day closes and then refuses commands", (): void => {
		const harness = openedHarness();
		walkIn(harness, "w1", at("08:00"));
		walkIn(harness, "w2", at("08:01"));
		expectOk(harness.run({ type: QUEUE_COMMAND.CALL_NEXT, roomId: ONE }, at("08:02")));
		expectOk(harness.run({ type: QUEUE_COMMAND.CLOSE_DAY }, at("17:00")));
		expect(harness.state().tickets.w1?.status).toBe(TICKET_STATUS.UNSERVED);
		expect(harness.state().tickets.w2?.status).toBe(TICKET_STATUS.UNSERVED);
		expect(harness.run({ type: QUEUE_COMMAND.CALL_NEXT, roomId: ONE }, at("17:01"))).toEqual({
			ok: false,
			code: ERROR_CODE.DAY_CLOSED,
		});
	});

	it("replays the log into the same state, and into any earlier state", (): void => {
		const harness = openedHarness();
		walkIn(harness, "w1", at("08:00"));
		const snapshotSeq = harness.state().seq;
		const before = harness.state();
		walkIn(harness, "w2", at("08:01"));
		expectOk(harness.run({ type: QUEUE_COMMAND.CALL_NEXT, roomId: ONE }, at("08:02")));
		expect(replay(harness.events())).toEqual(harness.state());
		expect(replayUntil(harness.events(), snapshotSeq)).toEqual(before);
	});
});
