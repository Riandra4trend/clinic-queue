import type {
	TAppointmentStatus,
	TBookingChannel,
	TNotificationKind,
	TOrderBasis,
	TPriorityFlag,
	TRoomPhase,
	TSlotType,
	TTicketKind,
	TTicketStatus,
	TWaitBasis,
} from "./keys.ts";
import type { TWaitRange } from "./views-public.ts";

export type TFlagView = {
	flag: TPriorityFlag;
	reason: string;
	offsetMinutes: number;
	at: number;
};

export type TStaffTicketView = {
	ticketId: string;
	number: string;
	roomId: string;
	status: TTicketStatus;
	kind: TTicketKind;
	patientName: string;
	initials: string;
	phoneMasked: string | null;
	appointmentId: string | null;
	scheduledAt: number | null;
	issuedAt: number;
	orderBasis: TOrderBasis;
	slotKey: number;
	sortKey: number;
	flags: readonly TFlagView[];
	recalls: number;
	skips: number;
	calledAt: number | null;
	startedAt: number | null;
	endedAt: number | null;
	position: number | null;
	wait: TWaitRange | null;
};

export type TDurationModel = {
	p50Minutes: number;
	p90Minutes: number;
	sampleSize: number;
	basis: TWaitBasis;
};

export type TStaffRoomView = {
	roomId: string;
	roomName: string;
	ticketPrefix: string;
	doctorId: string | null;
	doctorName: string | null;
	phase: TRoomPhase;
	openedAt: number | null;
	active: TStaffTicketView | null;
	waiting: readonly TStaffTicketView[];
	servedCount: number;
	durationModel: TDurationModel;
};

export type TQueueCounts = {
	waiting: number;
	active: number;
	done: number;
	noShow: number;
	cancelled: number;
};

export type TStaffQueueView = {
	clinicId: string;
	serviceDate: string;
	now: number;
	seq: number;
	closed: boolean;
	rooms: readonly TStaffRoomView[];
	finished: readonly TStaffTicketView[];
	counts: TQueueCounts;
};

export type TAppointmentView = {
	id: string;
	bookingCode: string;
	patientName: string;
	phoneMasked: string;
	doctorId: string;
	doctorName: string;
	roomId: string;
	roomName: string;
	serviceDate: string;
	slotAt: number;
	slotType: TSlotType;
	status: TAppointmentStatus;
	channel: TBookingChannel;
	checkedInAt: number | null;
	ticketNumber: string | null;
};

export type TCheckInQrView = {
	key: string;
	expiresAt: number;
	rotateAfterMs: number;
};

export type TOutboxMessageView = {
	id: string;
	at: number;
	kind: TNotificationKind;
	toMasked: string;
	body: string;
	ticketNumber: string | null;
};
