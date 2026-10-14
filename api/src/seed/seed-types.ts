import type { TClinicTimezone, TRole, TSlotType } from "@clinic-queue/contracts";

export type TSeedSession = {
	weekdays: readonly number[];
	start: string;
	end: string;
	slotMinutes: number;
	slotType: TSlotType;
};

export type TSeedRoom = {
	key: string;
	code: string;
	name: string;
	prefix: string;
	doctor: string | null;
	sessions: readonly TSeedSession[];
	walkInsPerSession: number;
};

export type TSeedDoctor = {
	key: string;
	name: string;
	specialty: string;
	medianMinutes: number;
	spread: number;
	username: string;
};

export type TSeedStaff = {
	username: string;
	displayName: string;
	role: TRole;
};

export type TSeedClinic = {
	slug: string;
	code: string;
	name: string;
	city: string;
	timezone: TClinicTimezone;
	doctors: readonly TSeedDoctor[];
	rooms: readonly TSeedRoom[];
	staff: readonly TSeedStaff[];
	lateRoomToday: string | null;
};
