import {
	MS_PER_DAY,
	type TDisplayView,
	type TPatientStatusView,
	type TStaffQueueView,
} from "@clinic-queue/contracts";
import { A, D, G } from "@mobily/ts-belt";
import type { TPatientRepo } from "../appointments/patient-repo.ts";
import type { TClinic } from "../catalog/clinic-repo.ts";
import type { TDoctorRepo } from "../catalog/doctor-repo.ts";
import type { TClock } from "../platform/clock.ts";
import { toDisplayView } from "../projections/display-view.ts";
import { type TPatientViewInput, toPatientStatusView } from "../projections/patient-view.ts";
import type { TProjectionContext } from "../projections/projection-context.ts";
import { toStaffQueueView } from "../projections/staff-view.ts";
import type { TQueueState, TRoomState, TTicket } from "../queue/queue-types.ts";
import {
	MAX_SAMPLES,
	ROLLING_WINDOW_DAYS,
	selectSamples,
	type TDurationSamples,
} from "../waiting/duration-model.ts";
import type { TConsultationRepo } from "./consultation-repo.ts";

const DEFAULT_SLOT_MINUTES = 15;
const CLINIC_POOL_LIMIT = 400;

export type TQueueReader = {
	context: (clinic: TClinic, state: TQueueState) => TProjectionContext;
	display: (clinic: TClinic, state: TQueueState, roomFilter: readonly string[]) => TDisplayView;
	staff: (clinic: TClinic, state: TQueueState) => TStaffQueueView;
	patient: (clinic: TClinic, state: TQueueState, input: TPatientViewInput) => TPatientStatusView | null;
};

export type TQueueReaderDeps = {
	clock: TClock;
	doctors: TDoctorRepo;
	patients: TPatientRepo;
	consultations: TConsultationRepo;
};

type TMemo = { seq: number; serviceDate: string | null; base: Omit<TProjectionContext, "now"> };

const slotMinutesOf = (room: TRoomState): number =>
	A.head(room.sessions)?.slotMinutes ?? DEFAULT_SLOT_MINUTES;

export const createQueueReader = (deps: TQueueReaderDeps): TQueueReader => {
	const memo = new Map<string, TMemo>();
	const buildBase = (clinic: TClinic, state: TQueueState): Omit<TProjectionContext, "now"> => {
		const since = deps.clock() - ROLLING_WINDOW_DAYS * MS_PER_DAY;
		const clinicPool = deps.consultations.recentForClinic(clinic.id, since, CLINIC_POOL_LIMIT);
		const durations = D.map(
			state.rooms,
			(room: TRoomState): TDurationSamples =>
				selectSamples({
					doctor: G.isNullable(room.doctorId)
						? []
						: deps.consultations.recentForDoctor(clinic.id, room.doctorId, since, MAX_SAMPLES),
					clinic: clinicPool,
					slotMinutes: slotMinutesOf(room),
				}),
		);
		return {
			clinicId: clinic.id,
			clinicName: clinic.name,
			doctorNames: deps.doctors.names(clinic.id),
			durations,
		};
	};
	const context = (clinic: TClinic, state: TQueueState): TProjectionContext => {
		const cached = memo.get(clinic.id);
		const fresh =
			G.isNotNullable(cached) && cached.seq === state.seq && cached.serviceDate === state.serviceDate
				? cached.base
				: buildBase(clinic, state);
		memo.set(clinic.id, { seq: state.seq, serviceDate: state.serviceDate, base: fresh });
		return { ...fresh, now: deps.clock() };
	};
	return {
		context,
		display: (clinic: TClinic, state: TQueueState, roomFilter: readonly string[]): TDisplayView =>
			toDisplayView(state, context(clinic, state), roomFilter),
		staff: (clinic: TClinic, state: TQueueState): TStaffQueueView => {
			const patientIds = A.uniq(
				A.map(D.values(state.tickets), (ticket: TTicket): string => ticket.patientRef),
			);
			return toStaffQueueView(state, {
				...context(clinic, state),
				patients: deps.patients.directory(clinic.id, patientIds),
			});
		},
		patient: (clinic: TClinic, state: TQueueState, input: TPatientViewInput): TPatientStatusView | null =>
			toPatientStatusView(state, context(clinic, state), input),
	};
};
