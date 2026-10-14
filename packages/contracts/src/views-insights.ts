import type { TActorType, TOrderBasis, TPriorityFlag, TRole, TSlotType } from "./keys.ts";
import type { TQueueEventType } from "./queue-keys.ts";
import type { TScheduleCreateInput } from "./schemas.ts";
import type { TStaffQueueView } from "./views-staff.ts";

export type TAuditEntryView = {
	id: string;
	at: number;
	actorType: TActorType;
	actorName: string | null;
	actorRole: TRole | null;
	action: string;
	targetType: string | null;
	targetId: string | null;
	requestId: string | null;
	details: Readonly<Record<string, unknown>>;
};

export type TQueueEventView = {
	seq: number;
	at: number;
	type: TQueueEventType;
	actorType: TActorType;
	actorName: string | null;
	ticketNumber: string | null;
	roomName: string | null;
	basis: TOrderBasis | null;
	flag: TPriorityFlag | null;
	reason: string | null;
};

export type TReplayView = {
	seq: number;
	maxSeq: number;
	events: readonly TQueueEventView[];
	queue: TStaffQueueView;
};

export type TSlotTypeNoShowView = {
	slotType: TSlotType;
	booked: number;
	noShows: number;
	rawRate: number;
	shrunkRate: number;
};

export type TOverbookingView = {
	scheduleId: string;
	date: string;
	doctorName: string;
	roomName: string;
	startTime: string;
	endTime: string;
	slotType: TSlotType;
	capacity: number;
	booked: number;
	noShowRate: number;
	recommendedExtra: number;
	expectedShows: number;
	overflowProbability: number;
	expectedOverflow: number;
};

export type TOverbookingPolicyView = {
	idleSlotCost: number;
	overflowCost: number;
	criticalRatio: number;
	maxExtra: number;
	priorStrength: number;
};

export type TNoShowInsightsView = {
	windowDays: number;
	clinicRate: number;
	totalBooked: number;
	slotTypes: readonly TSlotTypeNoShowView[];
	sessions: readonly TOverbookingView[];
	policy: TOverbookingPolicyView;
};

export type TDoctorDurationView = {
	doctorId: string;
	doctorName: string;
	sampleSize: number;
	p50Minutes: number;
	p90Minutes: number;
	windowDays: number;
};

export type TWaitInsightsView = {
	doctors: readonly TDoctorDurationView[];
};

export type TScheduleView = Omit<TScheduleCreateInput, "doctorId" | "roomId"> & {
	id: string;
	doctorId: string;
	doctorName: string;
	roomId: string;
	roomName: string;
	active: boolean;
};

export type TRemindersResult = {
	date: string;
	sent: number;
	skippedWithoutConsent: number;
};

export type TStatusLinkView = {
	ticketNumber: string;
	statusToken: string;
	expiresAt: number;
};
