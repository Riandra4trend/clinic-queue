import {
	APPOINTMENT_STATUS,
	atLocalMinute,
	BOOKING_CHANNEL,
	MS_PER_MINUTE,
	SLOT_TYPE,
	TICKET_KIND,
	type TTicketKind,
	weekdayOf,
} from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";
import type { TAppContext } from "../app-context.ts";
import type { TAppointment } from "../appointments/appointment-repo.ts";
import type { TPatient } from "../appointments/patient-repo.ts";
import type { TSchedule } from "../catalog/schedule-repo.ts";
import { bookingCode, ID_PREFIX } from "../platform/ids.ts";
import type { TRandom } from "../waiting/prng.ts";
import type { TSeededClinic } from "./seed-catalog.ts";
import { NO_SHOW_RATE, type TSeedDoctor, type TSeedRoom } from "./seed-data.ts";
import {
	between,
	chance,
	consultationMs,
	roundToMinute,
	standardNormal,
	syntheticName,
	syntheticPhone,
} from "./seed-random.ts";
import type { TPlannedVisit, TSessionContext, TVisitPlanOptions } from "./seed-visit-types.ts";

export type { TPlannedVisit, TVisitPlanOptions } from "./seed-visit-types.ts";

const CONSENT_SHARE = 0.72;
const STEP_OUT_SHARE = 0.05;
const TRANSFER_SHARE = 0.04;
const ONLINE_SHARE = 0.8;
const EARLY_MEAN_MINUTES = -11;
const ARRIVAL_SD_MINUTES = 9;
const WALK_IN_LEAD_MINUTES = 40;
const WALK_IN_CUTOFF_MINUTES = 45;
const ELDERLY_AGE = 65;
const CODE_SPACE = 10_000;
const DEFAULT_MEDIAN = 12;
const DEFAULT_SPREAD = 0.3;

const birthYearFor = (session: TSessionContext): number =>
	session.schedule.slotType === SLOT_TYPE.CHILD
		? Math.round(between(session.random, session.year - 12, session.year))
		: Math.round(between(session.random, session.year - 84, session.year - 18));

const newPatient = (session: TSessionContext, at: number): TPatient => {
	const patient: TPatient = {
		id: session.app.ids(ID_PREFIX.PATIENT),
		clinicId: session.seeded.clinic.id,
		fullName: syntheticName(session.random),
		phone: syntheticPhone(session.random),
		birthYear: birthYearFor(session),
		whatsappConsent: chance(session.random, CONSENT_SHARE),
	};
	session.app.patients.insert(patient, at);
	return patient;
};

const doctorOf = (session: TSessionContext): TSeedDoctor | undefined =>
	A.find(
		session.seeded.spec.doctors,
		(doctor: TSeedDoctor): boolean => session.seeded.doctorIds[doctor.key] === session.schedule.doctorId,
	) ?? undefined;

const visitOf = (
	session: TSessionContext,
	kind: TTicketKind,
	appointment: TAppointment | null,
	patient: TPatient,
	arrivesAt: number | null,
): TPlannedVisit => {
	const doctor = doctorOf(session);
	const age = session.year - (patient.birthYear ?? session.year);
	return {
		kind,
		roomId: session.schedule.roomId,
		patient,
		appointment,
		arrivesAt: G.isNullable(arrivesAt) ? null : roundToMinute(arrivesAt),
		durationMs: consultationMs(
			session.random,
			doctor?.medianMinutes ?? DEFAULT_MEDIAN,
			doctor?.spread ?? DEFAULT_SPREAD,
		),
		stepsOut: chance(session.random, STEP_OUT_SHARE),
		elderlyAge: age >= ELDERLY_AGE ? age : null,
		transfer: session.schedule.slotType !== SLOT_TYPE.DENTAL && chance(session.random, TRANSFER_SHARE),
	};
};

const bookedVisit = (session: TSessionContext, index: number): TPlannedVisit | undefined => {
	const { app, seeded, random, options, schedule } = session;
	const code = bookingCode(seeded.clinic.code, Math.floor(random() * CODE_SPACE));
	if (!chance(random, options.bookedShare) || app.appointments.codeTaken(seeded.clinic.id, code)) {
		return undefined;
	}
	const slotAt = session.sessionStart + index * schedule.slotMinutes * MS_PER_MINUTE;
	const patient = newPatient(session, options.bookedAt);
	const appointment: TAppointment = {
		id: app.ids(ID_PREFIX.APPOINTMENT),
		clinicId: seeded.clinic.id,
		bookingCode: code,
		patientId: patient.id,
		doctorId: schedule.doctorId,
		roomId: schedule.roomId,
		scheduleId: schedule.id,
		serviceDate: options.date,
		slotAt,
		slotMinutes: schedule.slotMinutes,
		slotType: schedule.slotType,
		status: APPOINTMENT_STATUS.BOOKED,
		channel: chance(random, ONLINE_SHARE) ? BOOKING_CHANNEL.ONLINE : BOOKING_CHANNEL.DESK,
		ticketId: null,
		checkedInAt: null,
	};
	app.appointments.insert(appointment, options.bookedAt);
	const shows = !chance(random, NO_SHOW_RATE[schedule.slotType]);
	const arrival = slotAt + (EARLY_MEAN_MINUTES + ARRIVAL_SD_MINUTES * standardNormal(random)) * MS_PER_MINUTE;
	return visitOf(session, TICKET_KIND.APPOINTMENT, appointment, patient, shows ? arrival : null);
};

const walkInVisit = (session: TSessionContext): TPlannedVisit => {
	const length =
		(session.schedule.endMinute - session.schedule.startMinute - WALK_IN_CUTOFF_MINUTES) * MS_PER_MINUTE;
	const arrival = between(
		session.random,
		session.sessionStart - WALK_IN_LEAD_MINUTES * MS_PER_MINUTE,
		session.sessionStart + length,
	);
	return visitOf(session, TICKET_KIND.WALK_IN, null, newPatient(session, arrival), arrival);
};

const walkInTarget = (session: TSessionContext): number => {
	const room = A.find(
		session.seeded.spec.rooms,
		(candidate: TSeedRoom): boolean => session.seeded.roomIds[candidate.key] === session.schedule.roomId,
	);
	const base = (room?.walkInsPerSession ?? 0) * session.options.walkInFactor;
	return Math.max(0, Math.round(base + between(session.random, -2, 2)));
};

const sessionVisits = (session: TSessionContext): readonly TPlannedVisit[] => {
	const slotCount = Math.floor(
		(session.schedule.endMinute - session.schedule.startMinute) / session.schedule.slotMinutes,
	);
	const booked = A.filterMap(
		A.makeWithIndex(slotCount, (index: number): number => index),
		(index: number): TPlannedVisit | undefined => bookedVisit(session, index),
	);
	const walkIns = session.options.walkIns
		? A.makeWithIndex(walkInTarget(session), (): TPlannedVisit => walkInVisit(session))
		: [];
	return A.concat(booked, walkIns);
};

export const planVisits = (
	app: TAppContext,
	seeded: TSeededClinic,
	random: TRandom,
	options: TVisitPlanOptions,
): readonly TPlannedVisit[] =>
	A.flat(
		A.map(
			app.schedules.forWeekday(seeded.clinic.id, weekdayOf(options.date)),
			(schedule: TSchedule): readonly TPlannedVisit[] =>
				sessionVisits({
					app,
					seeded,
					random,
					options,
					schedule,
					sessionStart: atLocalMinute(options.date, schedule.startMinute, seeded.clinic.timezone),
					year: Number(options.date.slice(0, 4)),
				}),
		),
	);
