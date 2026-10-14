import { MS_PER_MINUTE, PRIORITY_FLAG, TICKET_KIND } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import { accept, QUEUE_COMMAND, type TDecision, type TQueueCommand } from "../../src/queue/queue-commands.ts";
import { at, expectOk, type THarness } from "./queue-harness.ts";

export const ROOM_ONE = "room_one";
export const ROOM_TWO = "room_two";
export const FIRST_TICKET = "w1";
const REASON = "Alasan tercatat";

type TTicketCommandType =
	| typeof QUEUE_COMMAND.RECALL
	| typeof QUEUE_COMMAND.SKIP
	| typeof QUEUE_COMMAND.START
	| typeof QUEUE_COMMAND.COMPLETE
	| typeof QUEUE_COMMAND.NO_SHOW;

export const walkIn = (ticketId: string, roomId: string = ROOM_ONE): TQueueCommand => ({
	type: QUEUE_COMMAND.CHECK_IN,
	ticketId,
	roomId,
	kind: TICKET_KIND.WALK_IN,
	appointmentId: null,
	scheduledAt: null,
	patientRef: `patient_${ticketId}`,
	initials: "B. S.",
});

export const openRoom = (roomId: string = ROOM_ONE): TQueueCommand => ({
	type: QUEUE_COMMAND.OPEN_ROOM,
	roomId,
	doctorId: null,
});

export const closeRoom = (roomId: string = ROOM_ONE): TQueueCommand => ({
	type: QUEUE_COMMAND.CLOSE_ROOM,
	roomId,
});

export const callNext = (roomId: string = ROOM_ONE): TQueueCommand => ({
	type: QUEUE_COMMAND.CALL_NEXT,
	roomId,
});

export const onTicket = (type: TTicketCommandType, ticketId: string = FIRST_TICKET): TQueueCommand => ({
	type,
	ticketId,
});

export const flagElderly = (reason: string = REASON, ticketId: string = FIRST_TICKET): TQueueCommand => ({
	type: QUEUE_COMMAND.FLAG,
	ticketId,
	flag: PRIORITY_FLAG.ELDERLY,
	reason,
});

export const cancel = (reason: string = REASON, ticketId: string = FIRST_TICKET): TQueueCommand => ({
	type: QUEUE_COMMAND.CANCEL,
	ticketId,
	reason,
});

export const transfer = (toRoomId: string, reason: string = REASON): TQueueCommand => ({
	type: QUEUE_COMMAND.TRANSFER,
	ticketId: FIRST_TICKET,
	toRoomId,
	reason,
});

export const runInOrder = (harness: THarness, commands: readonly TQueueCommand[]): TDecision =>
	A.reduceWithIndex(
		commands,
		accept([]),
		(previous: TDecision, command: TQueueCommand, index: number): TDecision => {
			expectOk(previous);
			return harness.run(command, at("08:00") + index * MS_PER_MINUTE);
		},
	);
