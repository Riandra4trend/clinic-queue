type TValueOf<T> = T[keyof T];

export const ROLE = {
	ADMIN: "admin",
	DESK: "desk",
	DOCTOR: "doctor",
} as const;
export type TRole = TValueOf<typeof ROLE>;

export const TICKET_KIND = {
	APPOINTMENT: "appointment",
	WALK_IN: "walk_in",
} as const;
export type TTicketKind = TValueOf<typeof TICKET_KIND>;

export const TICKET_STATUS = {
	WAITING: "waiting",
	CALLED: "called",
	IN_SERVICE: "in_service",
	DONE: "done",
	NO_SHOW: "no_show",
	CANCELLED: "cancelled",
	UNSERVED: "unserved",
} as const;
export type TTicketStatus = TValueOf<typeof TICKET_STATUS>;

export const TERMINAL_TICKET_STATUSES: readonly TTicketStatus[] = [
	TICKET_STATUS.DONE,
	TICKET_STATUS.NO_SHOW,
	TICKET_STATUS.CANCELLED,
	TICKET_STATUS.UNSERVED,
];

export const ACTIVE_TICKET_STATUSES: readonly TTicketStatus[] = [
	TICKET_STATUS.CALLED,
	TICKET_STATUS.IN_SERVICE,
];

export const ORDER_BASIS = {
	APPOINTMENT: "appointment",
	WALK_IN_SLOT: "walk_in_slot",
	WALK_IN_OVERFLOW: "walk_in_overflow",
	LATE_APPOINTMENT: "late_appointment",
	REQUEUED: "requeued",
	TRANSFERRED: "transferred",
} as const;
export type TOrderBasis = TValueOf<typeof ORDER_BASIS>;

export const PRIORITY_FLAG = {
	ELDERLY: "elderly",
	PREGNANT: "pregnant",
	DISABILITY: "disability",
	URGENT: "urgent",
} as const;
export type TPriorityFlag = TValueOf<typeof PRIORITY_FLAG>;

export const APPOINTMENT_STATUS = {
	BOOKED: "booked",
	CHECKED_IN: "checked_in",
	COMPLETED: "completed",
	NO_SHOW: "no_show",
	CANCELLED: "cancelled",
} as const;
export type TAppointmentStatus = TValueOf<typeof APPOINTMENT_STATUS>;

export const SLOT_TYPE = {
	GENERAL: "general",
	FOLLOW_UP: "follow_up",
	DENTAL: "dental",
	CHILD: "child",
} as const;
export type TSlotType = TValueOf<typeof SLOT_TYPE>;

export const BOOKING_CHANNEL = {
	ONLINE: "online",
	DESK: "desk",
} as const;
export type TBookingChannel = TValueOf<typeof BOOKING_CHANNEL>;

export const ACTOR_TYPE = {
	STAFF: "staff",
	PATIENT: "patient",
	SYSTEM: "system",
} as const;
export type TActorType = TValueOf<typeof ACTOR_TYPE>;

export const ROOM_PHASE = {
	NOT_STARTED: "not_started",
	OPEN: "open",
	CLOSED: "closed",
} as const;
export type TRoomPhase = TValueOf<typeof ROOM_PHASE>;

export const PATIENT_PHASE = {
	BOOKED: "booked",
	WAITING: "waiting",
	CALLED: "called",
	IN_SERVICE: "in_service",
	DONE: "done",
	MISSED: "missed",
	CANCELLED: "cancelled",
	CLOSED: "closed",
} as const;
export type TPatientPhase = TValueOf<typeof PATIENT_PHASE>;

export const WAIT_BASIS = {
	DOCTOR: "doctor",
	CLINIC: "clinic",
	SCHEDULE: "schedule",
} as const;
export type TWaitBasis = TValueOf<typeof WAIT_BASIS>;

export const NOTIFICATION_KIND = {
	BOOKING_CONFIRMED: "booking_confirmed",
	REMINDER: "reminder",
	CHECKED_IN: "checked_in",
	POSITION_NEAR: "position_near",
	CALLED: "called",
	RECALLED: "recalled",
	TRANSFERRED: "transferred",
} as const;
export type TNotificationKind = TValueOf<typeof NOTIFICATION_KIND>;

export const NOTIFICATION_CHANNEL = {
	WHATSAPP: "whatsapp",
} as const;
export type TNotificationChannel = TValueOf<typeof NOTIFICATION_CHANNEL>;

export const SSE_EVENT = {
	SNAPSHOT: "snapshot",
	PING: "ping",
} as const;
export type TSseEvent = TValueOf<typeof SSE_EVENT>;

export const HEALTH_STATUS = {
	OK: "ok",
} as const;
export type THealthStatus = TValueOf<typeof HEALTH_STATUS>;

export const HEADER = {
	REQUEST_ID: "x-request-id",
	CONTENT_TYPE: "content-type",
	AUTHORIZATION: "authorization",
	LAST_EVENT_ID: "last-event-id",
} as const;

export const QUERY_PARAM = {
	TOKEN: "token",
	ROOMS: "rooms",
	DATE: "date",
	DOCTOR: "doctor",
	SEQ: "seq",
	LIMIT: "limit",
	CHECK_IN_KEY: "k",
	CLINIC: "c",
} as const;

export const SELF_CHECK_IN_MODE = {
	APPOINTMENT: "appointment",
	WALK_IN: "walk_in",
} as const;
export type TSelfCheckInMode = TValueOf<typeof SELF_CHECK_IN_MODE>;
