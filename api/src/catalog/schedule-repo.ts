import { minuteToClock, type TScheduleView, type TSlotType } from "@clinic-queue/contracts";
import { A, G } from "@mobily/ts-belt";
import type { TDb } from "../platform/db/database.ts";

type TScheduleRow = {
	id: string;
	doctor_id: string;
	doctor_name: string;
	room_id: string;
	room_name: string;
	weekday: number;
	start_minute: number;
	end_minute: number;
	slot_minutes: number;
	slot_type: TSlotType;
	active: number;
};

export type TSchedule = {
	id: string;
	doctorId: string;
	doctorName: string;
	roomId: string;
	roomName: string;
	weekday: number;
	startMinute: number;
	endMinute: number;
	slotMinutes: number;
	slotType: TSlotType;
};

export type TScheduleInsert = Omit<TSchedule, "doctorName" | "roomName"> & {
	clinicId: string;
	createdAt: number;
};

export type TScheduleRepo = {
	insert: (schedule: TScheduleInsert) => void;
	list: (clinicId: string) => readonly TSchedule[];
	forWeekday: (clinicId: string, weekday: number) => readonly TSchedule[];
	findById: (clinicId: string, scheduleId: string) => TSchedule | null;
	overlaps: (
		clinicId: string,
		roomId: string,
		weekday: number,
		startMinute: number,
		endMinute: number,
	) => boolean;
};

const toSchedule = (row: TScheduleRow): TSchedule => ({
	id: row.id,
	doctorId: row.doctor_id,
	doctorName: row.doctor_name,
	roomId: row.room_id,
	roomName: row.room_name,
	weekday: row.weekday,
	startMinute: row.start_minute,
	endMinute: row.end_minute,
	slotMinutes: row.slot_minutes,
	slotType: row.slot_type,
});

export const toScheduleView = (schedule: TSchedule): TScheduleView => ({
	id: schedule.id,
	doctorId: schedule.doctorId,
	doctorName: schedule.doctorName,
	roomId: schedule.roomId,
	roomName: schedule.roomName,
	weekday: schedule.weekday,
	startTime: minuteToClock(schedule.startMinute),
	endTime: minuteToClock(schedule.endMinute),
	slotMinutes: schedule.slotMinutes,
	slotType: schedule.slotType,
	active: true,
});

const SELECT = `SELECT s.id, s.doctor_id, d.name AS doctor_name, s.room_id, r.name AS room_name, s.weekday,
	s.start_minute, s.end_minute, s.slot_minutes, s.slot_type, s.active
	FROM schedules s
	JOIN doctors d ON d.id = s.doctor_id AND d.clinic_id = s.clinic_id
	JOIN rooms r ON r.id = s.room_id AND r.clinic_id = s.clinic_id
	WHERE s.clinic_id = ? AND s.active = 1`;
const ORDER = "ORDER BY s.weekday, s.start_minute, r.code";

export const scheduleRepo = (db: TDb): TScheduleRepo => ({
	insert: (schedule: TScheduleInsert): void => {
		db.run(
			`INSERT INTO schedules (id, clinic_id, doctor_id, room_id, weekday, start_minute, end_minute, slot_minutes,
				slot_type, active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
			schedule.id,
			schedule.clinicId,
			schedule.doctorId,
			schedule.roomId,
			schedule.weekday,
			schedule.startMinute,
			schedule.endMinute,
			schedule.slotMinutes,
			schedule.slotType,
			schedule.createdAt,
		);
	},
	list: (clinicId: string): readonly TSchedule[] =>
		A.map(db.all<TScheduleRow>(`${SELECT} ${ORDER}`, clinicId), toSchedule),
	forWeekday: (clinicId: string, weekday: number): readonly TSchedule[] =>
		A.map(db.all<TScheduleRow>(`${SELECT} AND s.weekday = ? ${ORDER}`, clinicId, weekday), toSchedule),
	findById: (clinicId: string, scheduleId: string): TSchedule | null => {
		const row = db.get<TScheduleRow>(`${SELECT} AND s.id = ?`, clinicId, scheduleId);
		return G.isNullable(row) ? null : toSchedule(row);
	},
	overlaps: (
		clinicId: string,
		roomId: string,
		weekday: number,
		startMinute: number,
		endMinute: number,
	): boolean =>
		G.isNotNullable(
			db.get<TScheduleRow>(
				`${SELECT} AND s.room_id = ? AND s.weekday = ? AND s.start_minute < ? AND s.end_minute > ?`,
				clinicId,
				roomId,
				weekday,
				endMinute,
				startMinute,
			),
		),
});
