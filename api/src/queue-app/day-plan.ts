import type { TRoomView } from "@clinic-queue/contracts";
import { atLocalMinute, weekdayOf } from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import type { TAppointmentRepo } from "../appointments/appointment-repo.ts";
import type { TClinic } from "../catalog/clinic-repo.ts";
import type { TRoomRepo } from "../catalog/room-repo.ts";
import type { TSchedule, TScheduleRepo } from "../catalog/schedule-repo.ts";
import type { TRoomPlan, TSessionPlan } from "../queue/queue-types.ts";

export type TDayPlanner = {
	plan: (clinic: TClinic, serviceDate: string) => readonly TRoomPlan[];
};

export type TDayPlannerDeps = {
	rooms: TRoomRepo;
	schedules: TScheduleRepo;
	appointments: TAppointmentRepo;
};

const toSession = (clinic: TClinic, serviceDate: string, schedule: TSchedule): TSessionPlan => ({
	startAt: atLocalMinute(serviceDate, schedule.startMinute, clinic.timezone),
	endAt: atLocalMinute(serviceDate, schedule.endMinute, clinic.timezone),
	slotMinutes: schedule.slotMinutes,
});

export const createDayPlanner = (deps: TDayPlannerDeps): TDayPlanner => ({
	plan: (clinic: TClinic, serviceDate: string): readonly TRoomPlan[] => {
		const schedules = deps.schedules.forWeekday(clinic.id, weekdayOf(serviceDate));
		return A.map(deps.rooms.list(clinic.id), (room: TRoomView): TRoomPlan => {
			const sessions = A.filter(schedules, (schedule: TSchedule): boolean => schedule.roomId === room.id);
			return {
				roomId: room.id,
				roomName: room.name,
				ticketPrefix: room.ticketPrefix,
				doctorId: A.head(sessions)?.doctorId ?? null,
				sessions: A.map(
					sessions,
					(schedule: TSchedule): TSessionPlan => toSession(clinic, serviceDate, schedule),
				),
				bookedSlots: deps.appointments.activeSlots(clinic.id, room.id, serviceDate),
			};
		});
	},
});
