import {
	QUEUE_ACTION,
	QUEUE_SYSTEM_COMMAND,
	type TErrorCode,
	type TPriorityFlag,
	type TQueuePolicy,
	type TTicketKind,
} from "@clinic-queue/contracts";
import type { TActor, TQueueEvent, TRoomPlan } from "./queue-types.ts";

export const QUEUE_COMMAND = {
	...QUEUE_ACTION,
	...QUEUE_SYSTEM_COMMAND,
} as const;

type TCommand<TType extends string, TFields> = { type: TType } & TFields;
type TTicketCommandType =
	| typeof QUEUE_COMMAND.RECALL
	| typeof QUEUE_COMMAND.SKIP
	| typeof QUEUE_COMMAND.START
	| typeof QUEUE_COMMAND.COMPLETE
	| typeof QUEUE_COMMAND.NO_SHOW;

export type TCheckInCommandFields = {
	ticketId: string;
	roomId: string;
	kind: TTicketKind;
	appointmentId: string | null;
	scheduledAt: number | null;
	patientRef: string;
	initials: string;
};

export type TQueueCommand =
	| TCommand<
			typeof QUEUE_COMMAND.OPEN_DAY,
			{ serviceDate: string; policy: TQueuePolicy; rooms: readonly TRoomPlan[] }
	  >
	| TCommand<typeof QUEUE_COMMAND.BOOK_SLOT, { roomId: string; slotAt: number }>
	| TCommand<typeof QUEUE_COMMAND.RELEASE_SLOT, { roomId: string; slotAt: number }>
	| TCommand<typeof QUEUE_COMMAND.OPEN_ROOM, { roomId: string; doctorId: string | null }>
	| TCommand<typeof QUEUE_COMMAND.CLOSE_ROOM, { roomId: string }>
	| TCommand<typeof QUEUE_COMMAND.CHECK_IN, TCheckInCommandFields>
	| TCommand<typeof QUEUE_COMMAND.FLAG, { ticketId: string; flag: TPriorityFlag; reason: string }>
	| TCommand<typeof QUEUE_COMMAND.CALL_NEXT, { roomId: string }>
	| TCommand<typeof QUEUE_COMMAND.COMPLETE_AND_CALL_NEXT, { roomId: string }>
	| TCommand<TTicketCommandType, { ticketId: string }>
	| TCommand<typeof QUEUE_COMMAND.CANCEL, { ticketId: string; reason: string }>
	| TCommand<typeof QUEUE_COMMAND.TRANSFER, { ticketId: string; toRoomId: string; reason: string }>
	| { type: typeof QUEUE_COMMAND.CLOSE_DAY };

export type TDecisionContext = {
	at: number;
	actor: TActor;
};

export type TDecision = { ok: true; events: readonly TQueueEvent[] } | { ok: false; code: TErrorCode };

export const accept = (events: readonly TQueueEvent[]): TDecision => ({ ok: true, events });

export const reject = (code: TErrorCode): TDecision => ({ ok: false, code });
