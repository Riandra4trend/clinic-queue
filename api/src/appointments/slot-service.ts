import {
	atLocalMinute,
	ERROR_CODE,
	formatClock,
	minuteToClock,
	type TDoctorSlotsView,
	type TSessionSlotsView,
	type TSlotView,
	toServiceDate,
	weekdayOf,
} from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";
import type { TClinic } from "../catalog/clinic-repo.ts";
import type { TDoctorRepo } from "../catalog/doctor-repo.ts";
import type { TSchedule, TScheduleRepo } from "../catalog/schedule-repo.ts";
import type { TClock } from "../platform/clock.ts";
import { appError } from "../platform/errors.ts";
import type { TQueueStore } from "../queue-app/queue-store.ts";
import type { TAppointmentRepo } from "./appointment-repo.ts";

export type TSlotService = {
	forDoctor: (clinic: TClinic, doctorId: string, serviceDate: string) => TDoctorSlotsView;
	findSession: (clinic: TClinic, doctorId: string, slotAt: number) => TSchedule | null;
};

export type TSlotServiceDeps = {
	clock: TClock;
	doctors: TDoctorRepo;
	schedules: TScheduleRepo;
	appointments: TAppointmentRepo;
	store: TQueueStore;
};

const slotTimes = (clinic: TClinic, serviceDate: string, schedule: TSchedule): readonly number[] =>
	A.makeWithIndex(
		Math.floor((schedule.endMinute - schedule.startMinute) / schedule.slotMinutes),
		(index: number): number =>
			atLocalMinute(serviceDate, schedule.startMinute + index * schedule.slotMinutes, clinic.timezone),
	);

export const createSlotService = (deps: TSlotServiceDeps): TSlotService => {
	const takenSlots = (clinic: TClinic, schedule: TSchedule, serviceDate: string): readonly number[] => {
		const booked = deps.appointments.activeSlots(clinic.id, schedule.roomId, serviceDate);
		const isToday = serviceDate === toServiceDate(deps.clock(), clinic.timezone);
		const walkIns = isToday
			? (deps.store.load(clinic.id, serviceDate).rooms[schedule.roomId]?.walkInSlots ?? [])
			: [];
		return A.concat(booked, walkIns);
	};
	const sessionView = (clinic: TClinic, serviceDate: string, schedule: TSchedule): TSessionSlotsView => {
		const taken = takenSlots(clinic, schedule, serviceDate);
		const now = deps.clock();
		return {
			scheduleId: schedule.id,
			roomId: schedule.roomId,
			roomName: schedule.roomName,
			startTime: minuteToClock(schedule.startMinute),
			endTime: minuteToClock(schedule.endMinute),
			slotType: schedule.slotType,
			slots: A.map(
				slotTimes(clinic, serviceDate, schedule),
				(slotAt: number): TSlotView => ({
					slotAt,
					time: formatClock(slotAt, clinic.timezone),
					available: slotAt > now && !A.includes(taken, slotAt),
				}),
			),
		};
	};
	return {
		forDoctor: (clinic: TClinic, doctorId: string, serviceDate: string): TDoctorSlotsView => {
			const doctor = deps.doctors.findById(clinic.id, doctorId);
			if (G.isNullable(doctor)) {
				throw appError(ERROR_CODE.DOCTOR_NOT_FOUND);
			}
			const schedules = A.filter(
				deps.schedules.forWeekday(clinic.id, weekdayOf(serviceDate)),
				(schedule: TSchedule): boolean => schedule.doctorId === doctorId,
			);
			return {
				doctorId,
				doctorName: doctor.name,
				date: serviceDate,
				sessions: A.map(
					schedules,
					(schedule: TSchedule): TSessionSlotsView => sessionView(clinic, serviceDate, schedule),
				),
			};
		},
		findSession: (clinic: TClinic, doctorId: string, slotAt: number): TSchedule | null => {
			const serviceDate = toServiceDate(slotAt, clinic.timezone);
			const schedule = A.find(
				deps.schedules.forWeekday(clinic.id, weekdayOf(serviceDate)),
				(candidate: TSchedule): boolean =>
					candidate.doctorId === doctorId && A.includes(slotTimes(clinic, serviceDate, candidate), slotAt),
			);
			return schedule ?? null;
		},
	};
};
