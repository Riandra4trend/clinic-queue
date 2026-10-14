import type {
	QUEUE_EVENT,
	TActorType,
	TOrderBasis,
	TPriorityFlag,
	TQueueEventType,
	TQueuePolicy,
	TTicketKind,
	TTicketStatus,
} from "@clinic-queue/contracts";

export type TActor = {
	type: TActorType;
	id: string | null;
};

export type TSessionPlan = {
	startAt: number;
	endAt: number;
	slotMinutes: number;
};

export type TRoomPlan = {
	roomId: string;
	roomName: string;
	ticketPrefix: string;
	doctorId: string | null;
	sessions: readonly TSessionPlan[];
	bookedSlots: readonly number[];
};

type TEventOf<TType extends TQueueEventType, TPayload> = {
	seq: number;
	at: number;
	actor: TActor;
	type: TType;
	payload: TPayload;
};

export type TTicketRef = { ticketId: string };
export type TRoomRef = { roomId: string };
export type TSlotRef = { roomId: string; slotAt: number };

export type TDayOpenedPayload = {
	serviceDate: string;
	policy: TQueuePolicy;
	rooms: readonly TRoomPlan[];
};

export type TRoomOpenedPayload = { roomId: string; doctorId: string | null };

export type TTicketIssuedPayload = {
	ticketId: string;
	number: string;
	roomId: string;
	kind: TTicketKind;
	appointmentId: string | null;
	scheduledAt: number | null;
	patientRef: string;
	initials: string;
	orderBasis: TOrderBasis;
	slotKey: number;
	takenSlot: number | null;
};

export type TPriorityFlaggedPayload = {
	ticketId: string;
	flag: TPriorityFlag;
	reason: string;
	offsetMinutes: number;
	sortKey: number;
};

export type TTicketCalledPayload = { ticketId: string; roomId: string };
export type TTicketSkippedPayload = { ticketId: string; sortKey: number; orderSeq: number };
export type TTicketTransferredPayload = {
	ticketId: string;
	fromRoomId: string;
	toRoomId: string;
	reason: string;
};
export type TTicketCancelledPayload = { ticketId: string; reason: string };
export type TEmptyPayload = Readonly<Record<string, never>>;

export type TQueueEvent =
	| TEventOf<typeof QUEUE_EVENT.DAY_OPENED, TDayOpenedPayload>
	| TEventOf<typeof QUEUE_EVENT.SLOT_BOOKED, TSlotRef>
	| TEventOf<typeof QUEUE_EVENT.SLOT_RELEASED, TSlotRef>
	| TEventOf<typeof QUEUE_EVENT.ROOM_OPENED, TRoomOpenedPayload>
	| TEventOf<typeof QUEUE_EVENT.ROOM_CLOSED, TRoomRef>
	| TEventOf<typeof QUEUE_EVENT.TICKET_ISSUED, TTicketIssuedPayload>
	| TEventOf<typeof QUEUE_EVENT.PRIORITY_FLAGGED, TPriorityFlaggedPayload>
	| TEventOf<typeof QUEUE_EVENT.TICKET_CALLED, TTicketCalledPayload>
	| TEventOf<typeof QUEUE_EVENT.TICKET_RECALLED, TTicketRef>
	| TEventOf<typeof QUEUE_EVENT.TICKET_SKIPPED, TTicketSkippedPayload>
	| TEventOf<typeof QUEUE_EVENT.SERVICE_STARTED, TTicketRef>
	| TEventOf<typeof QUEUE_EVENT.TICKET_TRANSFERRED, TTicketTransferredPayload>
	| TEventOf<typeof QUEUE_EVENT.TICKET_COMPLETED, TTicketRef>
	| TEventOf<typeof QUEUE_EVENT.TICKET_NO_SHOW, TTicketRef>
	| TEventOf<typeof QUEUE_EVENT.TICKET_CANCELLED, TTicketCancelledPayload>
	| TEventOf<typeof QUEUE_EVENT.DAY_CLOSED, TEmptyPayload>;

export type TEventByType<TType extends TQueueEventType> = Extract<TQueueEvent, { type: TType }>;
export type TPayloadOf<TType extends TQueueEventType> = TEventByType<TType>["payload"];

export type TFlagRecord = {
	flag: TPriorityFlag;
	reason: string;
	offsetMinutes: number;
	at: number;
	actorId: string | null;
};

export type THistoryEntry = {
	seq: number;
	at: number;
	type: TQueueEventType;
	roomId: string;
};

export type TTicket = {
	ticketId: string;
	number: string;
	roomId: string;
	kind: TTicketKind;
	status: TTicketStatus;
	appointmentId: string | null;
	scheduledAt: number | null;
	patientRef: string;
	initials: string;
	issuedAt: number;
	issueSeq: number;
	orderBasis: TOrderBasis;
	slotKey: number;
	sortKey: number;
	orderSeq: number;
	flags: readonly TFlagRecord[];
	recalls: number;
	skips: number;
	calledAt: number | null;
	startedAt: number | null;
	endedAt: number | null;
	history: readonly THistoryEntry[];
};

export type TRoomState = {
	roomId: string;
	roomName: string;
	ticketPrefix: string;
	doctorId: string | null;
	open: boolean;
	openedAt: number | null;
	sessions: readonly TSessionPlan[];
	bookedSlots: readonly number[];
	walkInSlots: readonly number[];
	lastWalkInKey: number | null;
	activeTicketId: string | null;
};

export type TCallRecord = {
	seq: number;
	at: number;
	ticketId: string;
	roomId: string;
	recall: boolean;
};

export type TQueueState = {
	serviceDate: string | null;
	seq: number;
	lastAt: number;
	policy: TQueuePolicy;
	closed: boolean;
	rooms: Readonly<Record<string, TRoomState>>;
	tickets: Readonly<Record<string, TTicket>>;
	counters: Readonly<Record<string, number>>;
	calls: readonly TCallRecord[];
};
