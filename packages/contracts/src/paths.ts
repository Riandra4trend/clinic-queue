const API = "/api";
const PUBLIC = `${API}/public`;
const CLINICS = `${API}/clinics`;

const publicClinic = (slug: string): string => `${PUBLIC}/clinics/${encodeURIComponent(slug)}`;
const clinic = (clinicId: string): string => `${CLINICS}/${encodeURIComponent(clinicId)}`;
const ticket = (clinicId: string, ticketId: string): string =>
	`${clinic(clinicId)}/tickets/${encodeURIComponent(ticketId)}`;
const room = (clinicId: string, roomId: string): string =>
	`${clinic(clinicId)}/rooms/${encodeURIComponent(roomId)}`;

export const API_PATH = {
	HEALTH: "/health",
	DEMO: `${API}/demo`,
	LOGIN: `${API}/auth/login`,
	LOGOUT: `${API}/auth/logout`,
	ME: `${API}/auth/me`,
	PUBLIC_CLINICS: `${PUBLIC}/clinics`,
	STATUS: `${PUBLIC}/status`,
	STATUS_STREAM: `${PUBLIC}/status/stream`,
	STATUS_CANCEL: `${PUBLIC}/status/cancel`,
	SELF_CHECK_IN: `${PUBLIC}/check-in`,
	publicClinic,
	publicSlots: (slug: string): string => `${publicClinic(slug)}/slots`,
	publicBook: (slug: string): string => `${publicClinic(slug)}/appointments`,
	publicDisplay: (slug: string): string => `${publicClinic(slug)}/display`,
	publicDisplayStream: (slug: string): string => `${publicClinic(slug)}/display/stream`,
	clinicQueue: (clinicId: string): string => `${clinic(clinicId)}/queue`,
	clinicQueueStream: (clinicId: string): string => `${clinic(clinicId)}/queue/stream`,
	clinicReplay: (clinicId: string): string => `${clinic(clinicId)}/queue/replay`,
	clinicAppointments: (clinicId: string): string => `${clinic(clinicId)}/appointments`,
	appointmentCheckIn: (clinicId: string, appointmentId: string): string =>
		`${clinic(clinicId)}/appointments/${encodeURIComponent(appointmentId)}/check-in`,
	walkIns: (clinicId: string): string => `${clinic(clinicId)}/walk-ins`,
	checkInQr: (clinicId: string): string => `${clinic(clinicId)}/check-in-qr`,
	roomAction: (clinicId: string, roomId: string, action: string): string =>
		`${room(clinicId, roomId)}/${action}`,
	ticketStatusLink: (clinicId: string, ticketId: string): string =>
		`${ticket(clinicId, ticketId)}/status-link`,
	ticketAction: (clinicId: string, ticketId: string, action: string): string =>
		`${ticket(clinicId, ticketId)}/${action}`,
	closeDay: (clinicId: string): string => `${clinic(clinicId)}/queue/close-day`,
	doctors: (clinicId: string): string => `${clinic(clinicId)}/doctors`,
	rooms: (clinicId: string): string => `${clinic(clinicId)}/rooms`,
	schedules: (clinicId: string): string => `${clinic(clinicId)}/schedules`,
	outbox: (clinicId: string): string => `${clinic(clinicId)}/outbox`,
	audit: (clinicId: string): string => `${clinic(clinicId)}/audit`,
	reminders: (clinicId: string): string => `${clinic(clinicId)}/reminders`,
	noShowInsights: (clinicId: string): string => `${clinic(clinicId)}/insights/no-show`,
	waitInsights: (clinicId: string): string => `${clinic(clinicId)}/insights/wait`,
} as const;

export const ROOM_ACTION_PATH = {
	OPEN: "open",
	CLOSE: "close",
	CALL_NEXT: "call-next",
	COMPLETE_AND_CALL_NEXT: "complete-and-call-next",
} as const;

export const TICKET_ACTION_PATH = {
	RECALL: "recall",
	SKIP: "skip",
	START: "start",
	COMPLETE: "complete",
	NO_SHOW: "no-show",
	CANCEL: "cancel",
	TRANSFER: "transfer",
	FLAG: "flag",
} as const;
