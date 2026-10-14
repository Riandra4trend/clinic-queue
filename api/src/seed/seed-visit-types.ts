import type { TTicketKind } from "@clinic-queue/contracts";
import type { TAppContext } from "../app-context.ts";
import type { TAppointment } from "../appointments/appointment-repo.ts";
import type { TPatient } from "../appointments/patient-repo.ts";
import type { TSchedule } from "../catalog/schedule-repo.ts";
import type { TRandom } from "../waiting/prng.ts";
import type { TSeededClinic } from "./seed-catalog.ts";

export type TPlannedVisit = {
	kind: TTicketKind;
	roomId: string;
	patient: TPatient;
	appointment: TAppointment | null;
	arrivesAt: number | null;
	durationMs: number;
	stepsOut: boolean;
	elderlyAge: number | null;
	transfer: boolean;
};

export type TVisitPlanOptions = {
	date: string;
	bookedShare: number;
	walkIns: boolean;
	walkInFactor: number;
	bookedAt: number;
};

export type TSessionContext = {
	app: TAppContext;
	seeded: TSeededClinic;
	random: TRandom;
	options: TVisitPlanOptions;
	schedule: TSchedule;
	sessionStart: number;
	year: number;
};
