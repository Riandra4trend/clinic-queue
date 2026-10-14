import {
	ACTOR_TYPE,
	ERROR_CODE,
	MS_PER_MINUTE,
	SELF_CHECK_IN_MODE,
	type TCheckInQrView,
	type TCheckInResult,
	type TSelfCheckInInput,
} from "@clinic-queue/contracts";
import { G } from "@mobily/ts-belt";
import { match } from "ts-pattern";
import { createAttemptLimiter, type TAttemptLimit } from "../auth/attempt-limiter.ts";
import type { TTokenService } from "../auth/tokens.ts";
import type { TClinic, TClinicRepo } from "../catalog/clinic-repo.ts";
import type { TClock } from "../platform/clock.ts";
import { appError } from "../platform/errors.ts";
import type { TActor } from "../queue/queue-types.ts";
import type { TAppointmentRepo } from "./appointment-repo.ts";
import type { TCheckInService } from "./check-in-service.ts";
import type { TPatientRepo } from "./patient-repo.ts";

export const CHECK_IN_KEY_TTL_MS = 120_000;
export const CHECK_IN_ROTATE_MS = 60_000;
export const BOOKING_CODE_ATTEMPTS: TAttemptLimit = { maxFailures: 5, windowMs: 15 * MS_PER_MINUTE };
export const QR_KEY_ATTEMPTS: TAttemptLimit = { maxFailures: 20, windowMs: CHECK_IN_KEY_TTL_MS };
const PHONE_SUFFIX = 4;
const PATIENT_ACTOR: TActor = { type: ACTOR_TYPE.PATIENT, id: null };

export type TSelfCheckIn = {
	qr: (clinic: TClinic) => TCheckInQrView;
	checkIn: (input: TSelfCheckInInput, requestId: string | null) => TCheckInResult;
};

export type TSelfCheckInDeps = {
	clock: TClock;
	tokens: TTokenService;
	clinics: TClinicRepo;
	appointments: TAppointmentRepo;
	patients: TPatientRepo;
	checkIns: TCheckInService;
};

export const createSelfCheckIn = (deps: TSelfCheckInDeps): TSelfCheckIn => {
	const codeAttempts = createAttemptLimiter(deps.clock, BOOKING_CODE_ATTEMPTS);
	const keyAttempts = createAttemptLimiter(deps.clock, QR_KEY_ATTEMPTS);
	const clinicFromKey = (key: string): TClinic => {
		const verified = deps.tokens.verifyCheckIn(key);
		if (!verified.ok) {
			throw appError(verified.code);
		}
		const clinic = deps.clinics.findById(verified.claims.cid);
		if (G.isNullable(clinic)) {
			throw appError(ERROR_CODE.CLINIC_NOT_FOUND);
		}
		return clinic;
	};
	return {
		qr: (clinic: TClinic): TCheckInQrView => {
			const expiresAt = deps.clock() + CHECK_IN_KEY_TTL_MS;
			return {
				key: deps.tokens.issueCheckIn({ cid: clinic.id }, expiresAt),
				expiresAt,
				rotateAfterMs: CHECK_IN_ROTATE_MS,
			};
		},
		checkIn: (input: TSelfCheckInInput, requestId: string | null): TCheckInResult => {
			const clinic = clinicFromKey(input.key);
			const actor = { clinic, actor: PATIENT_ACTOR, requestId };
			return match(input)
				.with({ mode: SELF_CHECK_IN_MODE.APPOINTMENT }, (byCode): TCheckInResult => {
					const codeKey = `${clinic.id}:${byCode.bookingCode}`;
					if (codeAttempts.blocked(codeKey) || keyAttempts.blocked(byCode.key)) {
						throw appError(ERROR_CODE.TOO_MANY_ATTEMPTS);
					}
					const appointment = deps.appointments.findByCode(clinic.id, byCode.bookingCode);
					const patient = G.isNullable(appointment)
						? null
						: deps.patients.findById(clinic.id, appointment.patientId);
					const matches =
						G.isNotNullable(patient?.phone) && patient.phone.slice(-PHONE_SUFFIX) === byCode.phoneLast4;
					if (G.isNullable(appointment) || !matches) {
						codeAttempts.fail(codeKey);
						keyAttempts.fail(byCode.key);
						throw appError(ERROR_CODE.APPOINTMENT_NOT_FOUND);
					}
					return deps.checkIns.appointment(actor, appointment);
				})
				.with(
					{ mode: SELF_CHECK_IN_MODE.WALK_IN },
					(walkIn): TCheckInResult =>
						deps.checkIns.walkIn({
							...actor,
							roomId: walkIn.roomId,
							patient: walkIn.patient,
							priority: null,
						}),
				)
				.exhaustive();
		},
	};
};
