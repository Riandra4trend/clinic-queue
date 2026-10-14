import {
	addDays,
	MS_PER_DAY,
	minuteToClock,
	type TDoctorDurationView,
	type TDoctorView,
	type TDurationModel,
	type TNoShowInsightsView,
	type TOverbookingView,
	type TSlotTypeNoShowView,
	type TWaitInsightsView,
	toServiceDate,
	WAIT_BASIS,
	weekdayOf,
} from "@clinic-queue/contracts";
import { A } from "@mobily/ts-belt";
import type { TAppointmentRepo } from "../appointments/appointment-repo.ts";
import type { TClinic } from "../catalog/clinic-repo.ts";
import type { TDoctorRepo } from "../catalog/doctor-repo.ts";
import type { TSchedule, TScheduleRepo } from "../catalog/schedule-repo.ts";
import { pooledRate, slotTypeRates, type TNoShowCount } from "../noshow/no-show-rates.ts";
import { adviseOverbooking, OVERBOOKING_POLICY } from "../noshow/overbooking.ts";
import type { TClock } from "../platform/clock.ts";
import type { TConsultationRepo } from "../queue-app/consultation-repo.ts";
import { MAX_SAMPLES, ROLLING_WINDOW_DAYS, summarize } from "../waiting/duration-model.ts";

export const NO_SHOW_WINDOW_DAYS = 60;
export const ADVICE_HORIZON_DAYS = 7;

export type TInsightsService = {
	noShow: (clinic: TClinic) => TNoShowInsightsView;
	wait: (clinic: TClinic) => TWaitInsightsView;
};

export type TInsightsDeps = {
	clock: TClock;
	doctors: TDoctorRepo;
	schedules: TScheduleRepo;
	appointments: TAppointmentRepo;
	consultations: TConsultationRepo;
};

const durationView = (doctor: TDoctorView, summary: TDurationModel): TDoctorDurationView => ({
	doctorId: doctor.id,
	doctorName: doctor.name,
	sampleSize: summary.sampleSize,
	p50Minutes: summary.p50Minutes,
	p90Minutes: summary.p90Minutes,
	windowDays: ROLLING_WINDOW_DAYS,
});

export const createInsightsService = (deps: TInsightsDeps): TInsightsService => ({
	noShow: (clinic: TClinic): TNoShowInsightsView => {
		const today = toServiceDate(deps.clock(), clinic.timezone);
		const counts = deps.appointments.noShowCounts(clinic.id, addDays(today, -NO_SHOW_WINDOW_DAYS), today);
		const rates = slotTypeRates(counts);
		const clinicRate = pooledRate(counts);
		const rateFor = (schedule: TSchedule): number =>
			A.find(rates, (rate: TSlotTypeNoShowView): boolean => rate.slotType === schedule.slotType)
				?.shrunkRate ?? clinicRate;
		const sessions = A.flat(
			A.makeWithIndex(ADVICE_HORIZON_DAYS, (offset: number): readonly TOverbookingView[] => {
				const date = addDays(today, offset);
				return A.map(
					deps.schedules.forWeekday(clinic.id, weekdayOf(date)),
					(schedule: TSchedule): TOverbookingView => {
						const capacity = Math.floor((schedule.endMinute - schedule.startMinute) / schedule.slotMinutes);
						const noShowRate = rateFor(schedule);
						const advice = adviseOverbooking(capacity, noShowRate);
						return {
							scheduleId: schedule.id,
							date,
							doctorName: schedule.doctorName,
							roomName: schedule.roomName,
							startTime: minuteToClock(schedule.startMinute),
							endTime: minuteToClock(schedule.endMinute),
							slotType: schedule.slotType,
							capacity,
							booked: deps.appointments.countForSession(clinic.id, schedule.id, date),
							noShowRate,
							...advice,
						};
					},
				);
			}),
		);
		return {
			windowDays: NO_SHOW_WINDOW_DAYS,
			clinicRate,
			totalBooked: A.reduce(counts, 0, (total: number, count: TNoShowCount): number => total + count.booked),
			slotTypes: rates,
			sessions,
			policy: OVERBOOKING_POLICY,
		};
	},
	wait: (clinic: TClinic): TWaitInsightsView => {
		const since = deps.clock() - ROLLING_WINDOW_DAYS * MS_PER_DAY;
		const byDoctor = deps.consultations.recentByDoctor(clinic.id, since);
		return {
			doctors: A.filterMap(
				deps.doctors.list(clinic.id),
				(doctor: TDoctorView): TDoctorDurationView | undefined => {
					const samples = A.take(byDoctor[doctor.id] ?? [], MAX_SAMPLES);
					return A.isEmpty(samples)
						? undefined
						: durationView(doctor, summarize({ values: samples, basis: WAIT_BASIS.DOCTOR }));
				},
			),
		};
	},
});
