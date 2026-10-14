import { NOTIFICATION_KIND, TICKET_KIND } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import { describe, expect, it } from "vitest";
import { planQueueNotifications, type TNotificationIntent } from "../../src/notify/notification-planner.ts";
import { QUEUE_COMMAND } from "../../src/queue/queue-commands.ts";
import { at, createHarness, expectOk, roomPlan, type THarness } from "../helpers/queue-harness.ts";

const ROOM = "room_one";

const walkIn = (harness: THarness, ticketId: string, time: number): void => {
	expectOk(
		harness.run(
			{
				type: QUEUE_COMMAND.CHECK_IN,
				ticketId,
				roomId: ROOM,
				kind: TICKET_KIND.WALK_IN,
				appointmentId: null,
				scheduledAt: null,
				patientRef: `p_${ticketId}`,
				initials: "R. H.",
			},
			time,
		),
	);
};

const kindsFor = (intents: readonly TNotificationIntent[], ticketId: string): readonly string[] =>
	A.map(
		A.filter(intents, (intent: TNotificationIntent): boolean => intent.ticketId === ticketId),
		(intent: TNotificationIntent): string => intent.kind,
	);

describe("notification planner", (): void => {
	it("tells a patient when they become third in line, once", (): void => {
		const harness = createHarness([roomPlan(ROOM, "A", [])]);
		A.forEach(["t1", "t2", "t3", "t4"], (id: string): void => walkIn(harness, id, at("08:00")));
		expectOk(harness.run({ type: QUEUE_COMMAND.OPEN_ROOM, roomId: ROOM, doctorId: null }, at("08:01")));
		const before = harness.state();
		const events = expectOk(harness.run({ type: QUEUE_COMMAND.CALL_NEXT, roomId: ROOM }, at("08:02")));
		const intents = planQueueNotifications(before, harness.state(), events);
		expect(kindsFor(intents, "t1")).toEqual([NOTIFICATION_KIND.CALLED]);
		expect(kindsFor(intents, "t4")).toEqual([NOTIFICATION_KIND.POSITION_NEAR]);
		expect(kindsFor(intents, "t2")).toEqual([]);
		const second = harness.state();
		const recall = expectOk(harness.run({ type: QUEUE_COMMAND.RECALL, ticketId: "t1" }, at("08:03")));
		expect(kindsFor(planQueueNotifications(second, harness.state(), recall), "t4")).toEqual([]);
		expect(kindsFor(planQueueNotifications(second, harness.state(), recall), "t1")).toEqual([
			NOTIFICATION_KIND.RECALLED,
		]);
	});

	it("does not send a separate near-the-front message to someone who just checked in", (): void => {
		const harness = createHarness([roomPlan(ROOM, "A", [])]);
		const before = harness.state();
		const events = expectOk(
			harness.run(
				{
					type: QUEUE_COMMAND.CHECK_IN,
					ticketId: "t1",
					roomId: ROOM,
					kind: TICKET_KIND.WALK_IN,
					appointmentId: null,
					scheduledAt: null,
					patientRef: "p1",
					initials: "R. H.",
				},
				at("08:00"),
			),
		);
		expect(kindsFor(planQueueNotifications(before, harness.state(), events), "t1")).toEqual([
			NOTIFICATION_KIND.CHECKED_IN,
		]);
	});
});
