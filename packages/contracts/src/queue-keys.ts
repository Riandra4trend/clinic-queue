type TValueOf<T> = T[keyof T];

export const QUEUE_EVENT = {
	DAY_OPENED: "day_opened",
	SLOT_BOOKED: "slot_booked",
	SLOT_RELEASED: "slot_released",
	ROOM_OPENED: "room_opened",
	ROOM_CLOSED: "room_closed",
	TICKET_ISSUED: "ticket_issued",
	PRIORITY_FLAGGED: "priority_flagged",
	TICKET_CALLED: "ticket_called",
	TICKET_RECALLED: "ticket_recalled",
	TICKET_SKIPPED: "ticket_skipped",
	SERVICE_STARTED: "service_started",
	TICKET_TRANSFERRED: "ticket_transferred",
	TICKET_COMPLETED: "ticket_completed",
	TICKET_NO_SHOW: "ticket_no_show",
	TICKET_CANCELLED: "ticket_cancelled",
	DAY_CLOSED: "day_closed",
} as const;
export type TQueueEventType = TValueOf<typeof QUEUE_EVENT>;

export const QUEUE_ACTION = {
	OPEN_ROOM: "open_room",
	CLOSE_ROOM: "close_room",
	CALL_NEXT: "call_next",
	COMPLETE_AND_CALL_NEXT: "complete_and_call_next",
	RECALL: "recall",
	SKIP: "skip",
	START: "start",
	COMPLETE: "complete",
	NO_SHOW: "no_show",
	CANCEL: "cancel",
	TRANSFER: "transfer",
	FLAG: "flag",
	CLOSE_DAY: "close_day",
} as const;
export type TQueueAction = TValueOf<typeof QUEUE_ACTION>;

export const AUDIT_ACTION = {
	LOGIN: "auth.login",
	LOGIN_FAILED: "auth.login_failed",
	LOGOUT: "auth.logout",
	APPOINTMENT_BOOKED: "appointment.booked",
	APPOINTMENT_CANCELLED: "appointment.cancelled",
	CHECK_IN_APPOINTMENT: "queue.check_in_appointment",
	CHECK_IN_WALK_IN: "queue.check_in_walk_in",
	QUEUE_ACTION: "queue.action",
	STATUS_VIEWED: "patient.status_viewed",
	DOCTOR_CREATED: "catalog.doctor_created",
	ROOM_CREATED: "catalog.room_created",
	SCHEDULE_CREATED: "catalog.schedule_created",
	REMINDERS_SENT: "notification.reminders_sent",
} as const;
export type TAuditAction = TValueOf<typeof AUDIT_ACTION>;

export const QUEUE_SYSTEM_COMMAND = {
	OPEN_DAY: "open_day",
	BOOK_SLOT: "book_slot",
	RELEASE_SLOT: "release_slot",
	CHECK_IN: "check_in",
} as const;

export const AUDIT_DETAIL = {
	COMMAND: "command",
	BOOKING_CODE: "bookingCode",
	FLAG: "flag",
	REASON: "reason",
	QUEUED: "queued",
	ROLE: "role",
	CHANNEL: "channel",
} as const;
