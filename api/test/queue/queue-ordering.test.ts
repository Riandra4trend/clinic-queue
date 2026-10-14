import {
	ERROR_CODE,
	ORDER_BASIS,
	PRIORITY_FLAG,
	QUEUE_EVENT,
	TICKET_KIND,
	type TQueuePolicy,
	type TTicketKind,
} from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { DEFAULT_POLICY, waitingInRoom } from "../../src/queue/ordering.ts";
import { QUEUE_COMMAND } from "../../src/queue/queue-commands.ts";
import type { TTicket } from "../../src/queue/queue-types.ts";
import { at, createHarness, expectOk, roomPlan, slotAt, type THarness } from "../helpers/queue-harness.ts";

const ROOM = "room_one";

const checkIn = (
	harness: THarness,
	ticketId: string,
	time: number,
	kind: TTicketKind,
	scheduledAt: number | null = null,
): void => {
	expectOk(
		harness.run(
			{
				type: QUEUE_COMMAND.CHECK_IN,
				ticketId,
				roomId: ROOM,
				kind,
				appointmentId: kind === TICKET_KIND.APPOINTMENT ? `appt_${ticketId}` : null,
				scheduledAt,
				patientRef: `patient_${ticketId}`,
				initials: "S. W.",
			},
			time,
		),
	);
};

const order = (harness: THarness): readonly string[] =>
	A.map(waitingInRoom(harness.state(), ROOM), (ticket: TTicket): string => ticket.ticketId);

const CLINIC_POLICY: TQueuePolicy = {
	...DEFAULT_POLICY,
	graceMinutes: 0,
	priorityOffsetMinutes: { ...DEFAULT_POLICY.priorityOffsetMinutes, [PRIORITY_FLAG.ELDERLY]: 45 },
	requeuePlaces: 1,
};

describe("queue ordering policy", (): void => {
	it("follows a clinic's own grace window, flag offset and requeue places instead of the defaults", (): void => {
		const harness = createHarness([roomPlan(ROOM, "A", [0])], CLINIC_POLICY);
		checkIn(harness, "walk_1", at("07:40"), TICKET_KIND.WALK_IN);
		checkIn(harness, "walk_2", at("07:41"), TICKET_KIND.WALK_IN);
		checkIn(harness, "walk_3", at("07:42"), TICKET_KIND.WALK_IN);
		checkIn(harness, "appt_1", at("08:05"), TICKET_KIND.APPOINTMENT, slotAt("08:00", 0));
		expect(harness.state().tickets.appt_1?.orderBasis).toBe(ORDER_BASIS.LATE_APPOINTMENT);
		const flagged = expectOk(
			harness.run(
				{
					type: QUEUE_COMMAND.FLAG,
					ticketId: "walk_3",
					flag: PRIORITY_FLAG.ELDERLY,
					reason: "Lansia 81 tahun",
				},
				at("08:06"),
			),
		);
		expect(flagged[0]?.payload).toMatchObject({ offsetMinutes: 45 });
		expect(order(harness)).toEqual(["walk_3", "walk_1", "walk_2", "appt_1"]);
		expectOk(harness.run({ type: QUEUE_COMMAND.OPEN_ROOM, roomId: ROOM, doctorId: null }, at("08:07")));
		expectOk(harness.run({ type: QUEUE_COMMAND.CALL_NEXT, roomId: ROOM }, at("08:08")));
		expectOk(harness.run({ type: QUEUE_COMMAND.SKIP, ticketId: "walk_3" }, at("08:10")));
		expect(order(harness)).toEqual(["walk_1", "walk_3", "walk_2", "appt_1"]);
	});

	it("gives walk-ins the next free slot so they never push a booking back", (): void => {
		const harness = createHarness([roomPlan(ROOM, "A", [0, 1])]);
		checkIn(harness, "walk_1", at("07:30"), TICKET_KIND.WALK_IN);
		checkIn(harness, "walk_2", at("07:35"), TICKET_KIND.WALK_IN);
		checkIn(harness, "appt_1", at("07:50"), TICKET_KIND.APPOINTMENT, slotAt("08:00", 0));
		const state = harness.state();
		expect(state.tickets.walk_1?.slotKey).toBe(slotAt("08:00", 2));
		expect(state.tickets.walk_2?.slotKey).toBe(slotAt("08:00", 3));
		expect(state.tickets.appt_1?.orderBasis).toBe(ORDER_BASIS.APPOINTMENT);
		expect(order(harness)).toEqual(["appt_1", "walk_1", "walk_2"]);
		expect(state.tickets.walk_1?.number).toBe("A-001");
		expect(state.tickets.appt_1?.number).toBe("A-003");
	});

	it("keeps the slot for a booking that arrives within the grace window", (): void => {
		const harness = createHarness([roomPlan(ROOM, "A", [2])]);
		checkIn(harness, "walk_1", at("08:20"), TICKET_KIND.WALK_IN);
		checkIn(harness, "appt_1", at("08:39"), TICKET_KIND.APPOINTMENT, slotAt("08:00", 2));
		expect(harness.state().tickets.appt_1?.slotKey).toBe(slotAt("08:00", 2));
		expect(order(harness)).toEqual(["walk_1", "appt_1"]);
	});

	it("sends a booking that arrives after the grace window to the walk-in line", (): void => {
		const harness = createHarness([roomPlan(ROOM, "A", [0])]);
		checkIn(harness, "walk_1", at("08:05"), TICKET_KIND.WALK_IN);
		checkIn(harness, "late_1", at("08:11"), TICKET_KIND.APPOINTMENT, slotAt("08:00", 0));
		const late = harness.state().tickets.late_1;
		expect(late?.orderBasis).toBe(ORDER_BASIS.LATE_APPOINTMENT);
		expect(late?.slotKey).toBe(slotAt("08:00", 2));
		expect(order(harness)).toEqual(["walk_1", "late_1"]);
	});

	it("places walk-ins after the session when every slot is taken", (): void => {
		const harness = createHarness([roomPlan(ROOM, "A", [0, 1, 2, 3, 4, 5, 6, 7])]);
		checkIn(harness, "walk_1", at("08:00"), TICKET_KIND.WALK_IN);
		checkIn(harness, "walk_2", at("08:01"), TICKET_KIND.WALK_IN);
		const state = harness.state();
		expect(state.tickets.walk_1?.orderBasis).toBe(ORDER_BASIS.WALK_IN_OVERFLOW);
		expect(state.tickets.walk_1?.slotKey).toBe(at("10:00"));
		expect(state.tickets.walk_2?.slotKey).toBeGreaterThan(at("10:00"));
	});

	it("moves a flagged patient forward by the configured offset and records the reason", (): void => {
		const harness = createHarness([roomPlan(ROOM, "A", [])]);
		checkIn(harness, "walk_1", at("08:00"), TICKET_KIND.WALK_IN);
		checkIn(harness, "walk_2", at("08:01"), TICKET_KIND.WALK_IN);
		checkIn(harness, "walk_3", at("08:02"), TICKET_KIND.WALK_IN);
		const events = expectOk(
			harness.run(
				{
					type: QUEUE_COMMAND.FLAG,
					ticketId: "walk_3",
					flag: PRIORITY_FLAG.ELDERLY,
					reason: "Lansia 72 tahun",
				},
				at("08:05"),
			),
		);
		expect(events[0]?.type).toBe(QUEUE_EVENT.PRIORITY_FLAGGED);
		expect(harness.state().tickets.walk_3?.sortKey).toBe(slotAt("08:00", 2) - 20 * 60_000);
		expect(order(harness)).toEqual(["walk_1", "walk_3", "walk_2"]);
		expect(harness.state().tickets.walk_3?.flags[0]?.reason).toBe("Lansia 72 tahun");
		const again = harness.run(
			{ type: QUEUE_COMMAND.FLAG, ticketId: "walk_3", flag: PRIORITY_FLAG.ELDERLY, reason: "Lansia" },
			at("08:06"),
		);
		expect(again).toEqual({ ok: false, code: ERROR_CODE.ALREADY_FLAGGED });
	});

	it("does not let a smaller second flag undo the first", (): void => {
		const harness = createHarness([roomPlan(ROOM, "A", [])]);
		checkIn(harness, "walk_1", at("08:00"), TICKET_KIND.WALK_IN);
		expectOk(
			harness.run(
				{ type: QUEUE_COMMAND.FLAG, ticketId: "walk_1", flag: PRIORITY_FLAG.URGENT, reason: "Sesak napas" },
				at("08:01"),
			),
		);
		const afterUrgent = harness.state().tickets.walk_1?.sortKey;
		expectOk(
			harness.run(
				{
					type: QUEUE_COMMAND.FLAG,
					ticketId: "walk_1",
					flag: PRIORITY_FLAG.ELDERLY,
					reason: "Usia 80 tahun",
				},
				at("08:02"),
			),
		);
		expect(harness.state().tickets.walk_1?.sortKey).toBe(afterUrgent);
	});
});
