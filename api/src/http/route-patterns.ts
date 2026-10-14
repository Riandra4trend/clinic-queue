const PUBLIC_CLINIC = "/api/public/clinics/:slug";
const CLINIC = "/api/clinics/:clinicId";

export const ROUTE = {
	PUBLIC_CLINICS: "/api/public/clinics",
	PUBLIC_CLINIC,
	PUBLIC_SLOTS: `${PUBLIC_CLINIC}/slots`,
	PUBLIC_BOOK: `${PUBLIC_CLINIC}/appointments`,
	PUBLIC_DISPLAY: `${PUBLIC_CLINIC}/display`,
	PUBLIC_DISPLAY_STREAM: `${PUBLIC_CLINIC}/display/stream`,
	STATUS: "/api/public/status",
	STATUS_STREAM: "/api/public/status/stream",
	STATUS_CANCEL: "/api/public/status/cancel",
	SELF_CHECK_IN: "/api/public/check-in",
	CLINIC_ALL: `${CLINIC}/*`,
	QUEUE: `${CLINIC}/queue`,
	QUEUE_STREAM: `${CLINIC}/queue/stream`,
	QUEUE_REPLAY: `${CLINIC}/queue/replay`,
	CLOSE_DAY: `${CLINIC}/queue/close-day`,
	APPOINTMENTS: `${CLINIC}/appointments`,
	APPOINTMENT_CHECK_IN: `${CLINIC}/appointments/:appointmentId/check-in`,
	WALK_INS: `${CLINIC}/walk-ins`,
	CHECK_IN_QR: `${CLINIC}/check-in-qr`,
	ROOM_ACTION: `${CLINIC}/rooms/:roomId/:action`,
	TICKET_ACTION: `${CLINIC}/tickets/:ticketId/:action`,
	TICKET_STATUS_LINK: `${CLINIC}/tickets/:ticketId/status-link`,
	DOCTORS: `${CLINIC}/doctors`,
	ROOMS: `${CLINIC}/rooms`,
	SCHEDULES: `${CLINIC}/schedules`,
	OUTBOX: `${CLINIC}/outbox`,
	AUDIT: `${CLINIC}/audit`,
	REMINDERS: `${CLINIC}/reminders`,
	NO_SHOW_INSIGHTS: `${CLINIC}/insights/no-show`,
	WAIT_INSIGHTS: `${CLINIC}/insights/wait`,
} as const;

export const ROUTE_PARAM = {
	SLUG: "slug",
	CLINIC_ID: "clinicId",
	APPOINTMENT_ID: "appointmentId",
	ROOM_ID: "roomId",
	TICKET_ID: "ticketId",
	ACTION: "action",
} as const;
