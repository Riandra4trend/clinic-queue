import {
	AUDIT_ACTION,
	ERROR_CODE,
	parseClock,
	type TClinicPublicView,
	type TDoctorCreateInput,
	type TDoctorView,
	type TPublicDoctorView,
	type TRoomCreateInput,
	type TRoomView,
	type TScheduleCreateInput,
	type TScheduleView,
	type TSlotType,
	toServiceDate,
} from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";
import { AUDIT_TARGET, type TAuditLog } from "../audit/audit-log.ts";
import { FIELD, VALIDATION_ISSUE } from "../messages/errors/message.ts";
import type { TClock } from "../platform/clock.ts";
import { appError } from "../platform/errors.ts";
import { ID_PREFIX, type TIdSource } from "../platform/ids.ts";
import type { TActor } from "../queue/queue-types.ts";
import { type TClinic, toClinicSummary } from "./clinic-repo.ts";
import type { TDoctorRepo } from "./doctor-repo.ts";
import type { TRoomRepo } from "./room-repo.ts";
import { type TSchedule, type TScheduleRepo, toScheduleView } from "./schedule-repo.ts";

export type TCatalogActor = {
	clinic: TClinic;
	actor: TActor;
	requestId: string | null;
};

export type TCatalogService = {
	publicView: (clinic: TClinic) => TClinicPublicView;
	schedules: (clinic: TClinic) => readonly TScheduleView[];
	createDoctor: (context: TCatalogActor, input: TDoctorCreateInput) => TDoctorView;
	createRoom: (context: TCatalogActor, input: TRoomCreateInput) => TRoomView;
	createSchedule: (context: TCatalogActor, input: TScheduleCreateInput) => TScheduleView;
};

export type TCatalogDeps = {
	clock: TClock;
	ids: TIdSource;
	doctors: TDoctorRepo;
	rooms: TRoomRepo;
	schedules: TScheduleRepo;
	audit: TAuditLog;
};

type TCatalogAuditAction =
	| typeof AUDIT_ACTION.DOCTOR_CREATED
	| typeof AUDIT_ACTION.ROOM_CREATED
	| typeof AUDIT_ACTION.SCHEDULE_CREATED;

export const createCatalogService = (deps: TCatalogDeps): TCatalogService => {
	const audited = (
		context: TCatalogActor,
		action: TCatalogAuditAction,
		targetType: string,
		targetId: string,
	): void =>
		deps.audit.record({
			clinicId: context.clinic.id,
			actor: context.actor,
			action,
			targetType,
			targetId,
			requestId: context.requestId,
			details: {},
		});
	return {
		publicView: (clinic: TClinic): TClinicPublicView => {
			const schedules = deps.schedules.list(clinic.id);
			return {
				clinic: toClinicSummary(clinic),
				today: toServiceDate(deps.clock(), clinic.timezone),
				doctors: A.map(deps.doctors.list(clinic.id), (doctor: TDoctorView): TPublicDoctorView => {
					const own = A.filter(schedules, (schedule: TSchedule): boolean => schedule.doctorId === doctor.id);
					return {
						...doctor,
						slotTypes: A.uniq(A.map(own, (schedule: TSchedule): TSlotType => schedule.slotType)),
						weekdays: A.uniq(A.map(own, (schedule: TSchedule): number => schedule.weekday)),
					};
				}),
				rooms: deps.rooms.list(clinic.id),
			};
		},
		schedules: (clinic: TClinic): readonly TScheduleView[] =>
			A.map(deps.schedules.list(clinic.id), toScheduleView),
		createDoctor: (context: TCatalogActor, input: TDoctorCreateInput): TDoctorView => {
			const id = deps.ids(ID_PREFIX.DOCTOR);
			deps.doctors.insert({
				id,
				clinicId: context.clinic.id,
				name: input.name,
				specialty: input.specialty,
				createdAt: deps.clock(),
			});
			audited(context, AUDIT_ACTION.DOCTOR_CREATED, AUDIT_TARGET.DOCTOR, id);
			return { id, name: input.name, specialty: input.specialty, active: true };
		},
		createRoom: (context: TCatalogActor, input: TRoomCreateInput): TRoomView => {
			if (deps.rooms.prefixTaken(context.clinic.id, input.code, input.ticketPrefix)) {
				throw appError(ERROR_CODE.VALIDATION_ERROR, [
					{ loc: FIELD.TICKET_PREFIX, msg: VALIDATION_ISSUE.TAKEN },
				]);
			}
			const id = deps.ids(ID_PREFIX.ROOM);
			deps.rooms.insert({ id, clinicId: context.clinic.id, ...input, createdAt: deps.clock() });
			audited(context, AUDIT_ACTION.ROOM_CREATED, AUDIT_TARGET.ROOM, id);
			return { id, ...input, active: true };
		},
		createSchedule: (context: TCatalogActor, input: TScheduleCreateInput): TScheduleView => {
			const clinicId = context.clinic.id;
			const doctor = deps.doctors.findById(clinicId, input.doctorId);
			const room = deps.rooms.findById(clinicId, input.roomId);
			if (G.isNullable(doctor)) {
				throw appError(ERROR_CODE.DOCTOR_NOT_FOUND);
			}
			if (G.isNullable(room)) {
				throw appError(ERROR_CODE.ROOM_NOT_FOUND);
			}
			const startMinute = parseClock(input.startTime);
			const endMinute = parseClock(input.endTime);
			if (deps.schedules.overlaps(clinicId, room.id, input.weekday, startMinute, endMinute)) {
				throw appError(ERROR_CODE.SCHEDULE_CONFLICT);
			}
			const schedule: TSchedule = {
				id: deps.ids(ID_PREFIX.SCHEDULE),
				doctorId: doctor.id,
				doctorName: doctor.name,
				roomId: room.id,
				roomName: room.name,
				weekday: input.weekday,
				startMinute,
				endMinute,
				slotMinutes: input.slotMinutes,
				slotType: input.slotType,
			};
			deps.schedules.insert({ ...schedule, clinicId, createdAt: deps.clock() });
			audited(context, AUDIT_ACTION.SCHEDULE_CREATED, AUDIT_TARGET.SCHEDULE, schedule.id);
			return toScheduleView(schedule);
		},
	};
};
