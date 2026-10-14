import type {
	THealthStatus,
	TPatientPhase,
	TRole,
	TRoomPhase,
	TSlotType,
	TTicketStatus,
	TWaitBasis,
} from "./keys.ts";

export type THealthView = {
	status: THealthStatus;
	service: string;
	version: string;
	time: string;
};

export type TClinicSummary = {
	id: string;
	slug: string;
	name: string;
	city: string;
	timezone: string;
};

export type TDoctorView = {
	id: string;
	name: string;
	specialty: string;
	active: boolean;
};

export type TRoomView = {
	id: string;
	code: string;
	name: string;
	ticketPrefix: string;
	active: boolean;
};

export type TPublicDoctorView = TDoctorView & {
	slotTypes: readonly TSlotType[];
	weekdays: readonly number[];
};

export type TClinicPublicView = {
	clinic: TClinicSummary;
	today: string;
	doctors: readonly TPublicDoctorView[];
	rooms: readonly TRoomView[];
};

export type TSlotView = {
	slotAt: number;
	time: string;
	available: boolean;
};

export type TSessionSlotsView = {
	scheduleId: string;
	roomId: string;
	roomName: string;
	startTime: string;
	endTime: string;
	slotType: TSlotType;
	slots: readonly TSlotView[];
};

export type TDoctorSlotsView = {
	doctorId: string;
	doctorName: string;
	date: string;
	sessions: readonly TSessionSlotsView[];
};

export type TBookingConfirmation = {
	appointmentId: string;
	bookingCode: string;
	serviceDate: string;
	slotAt: number;
	doctorName: string;
	roomName: string;
	statusToken: string;
	expiresAt: number;
};

export type TWaitRange = {
	lowMinutes: number;
	highMinutes: number;
	basis: TWaitBasis;
	sampleSize: number;
};

export type TDisplayTicket = {
	number: string;
	initials: string;
};

export type TDisplayCurrent = TDisplayTicket & {
	status: TTicketStatus;
	calledAt: number;
	recalls: number;
};

export type TDisplayRoom = {
	roomId: string;
	roomName: string;
	doctorName: string | null;
	phase: TRoomPhase;
	current: TDisplayCurrent | null;
	next: readonly TDisplayTicket[];
	waitingCount: number;
};

export type TDisplayCall = {
	seq: number;
	number: string;
	roomName: string;
	at: number;
	recall: boolean;
};

export type TDisplayView = {
	clinicName: string;
	serviceDate: string;
	now: number;
	seq: number;
	rooms: readonly TDisplayRoom[];
	recentCalls: readonly TDisplayCall[];
};

export type TPatientStatusView = {
	clinicName: string;
	serviceDate: string;
	phase: TPatientPhase;
	ticketNumber: string | null;
	roomName: string | null;
	doctorName: string | null;
	roomPhase: TRoomPhase | null;
	position: number | null;
	aheadCount: number | null;
	wait: TWaitRange | null;
	scheduledAt: number | null;
	bookingCode: string | null;
	calledAt: number | null;
	now: number;
	seq: number;
	expiresAt: number;
};

export type TCheckInResult = {
	ticketId: string;
	ticketNumber: string;
	roomName: string;
	statusToken: string;
	position: number | null;
};

export type TStaffIdentity = {
	id: string;
	displayName: string;
	role: TRole;
	doctorId: string | null;
};

export type TStaffSessionView = {
	staff: TStaffIdentity;
	clinic: TClinicSummary;
};

export type TDemoAccount = {
	clinicSlug: string;
	clinicName: string;
	username: string;
	displayName: string;
	role: TRole;
};

export type TDemoView = {
	enabled: boolean;
	pin: string | null;
	accounts: readonly TDemoAccount[];
};
